import { randomBytes } from 'crypto'
import {
    All,
    Controller,
    OnModuleDestroy,
    OnModuleInit,
    Optional,
    Post,
    Req,
    Res,
} from '@nestjs/common'
import type { Request, Response } from 'express'
import { ApiExcludeController } from '@nestjs/swagger'
import { AiCallLogService } from '../ai/ai-call-log.service'
import { aiHttpError } from '../ai/ai.errors'
import { AiFeatureKey } from '../ai/ai-features'
import { AiSettingsService, type AiSettingsSnapshot } from '../ai/ai-settings.service'
import { AiCallLogOutcome } from '../ai/entities/ai-call-log.entity'
import { Public } from '../util/constants'
import { AgentHelperBroker, type HelperHttpResponse } from './helper-broker'

type AuthedRequest = Request & { user?: { id?: string } }

@ApiExcludeController()
@Controller('__agent-helper')
export class AgentHelperController implements OnModuleInit, OnModuleDestroy {
    private readonly sessions = new Map<string, { userId: string; broker: AgentHelperBroker }>()
    private readonly byUser = new Map<string, string>()
    private unsubscribeSettings: (() => void) | null = null
    private agentHelperEnabled = true
    private dropSessionsTimer: ReturnType<typeof setTimeout> | null = null

    constructor(
        @Optional() private readonly aiSettings?: AiSettingsService,
        @Optional() private readonly callLogs?: AiCallLogService,
    ) {}

    onModuleInit(): void {
        if (!this.aiSettings) return
        this.unsubscribeSettings = this.aiSettings.onSettingsChanged((snapshot) => {
            void this.applySettings(snapshot)
        })
        void this.aiSettings.getSnapshot().then((snapshot) => this.applySettings(snapshot))
    }

    onModuleDestroy(): void {
        this.unsubscribeSettings?.()
        if (this.dropSessionsTimer) clearTimeout(this.dropSessionsTimer)
    }

    @Post('session')
    async open(@Req() req: AuthedRequest, @Res() res: Response) {
        const userId = String(req.user?.id || '')
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized.' })
            return
        }
        if (!(await this.isAgentHelperOn())) {
            res.status(403).json(aiHttpError('AI_001'))
            await this.logAgentHelperRefusal(userId, 'POST', '/__agent-helper/session', req)
            return
        }
        const token = this.tokenFor(userId, requestedToken(req.body))
        res.status(200).json({ token })
    }

    @Post('session/end')
    end(@Req() req: AuthedRequest, @Res() res: Response) {
        const userId = String(req.user?.id || '')
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized.' })
            return
        }
        this.replaceUser(userId)
        res.status(204).end()
    }

    @Public()
    @All('mcp')
    mcp(@Req() req: Request, @Res() res: Response) {
        return this.forward(req, res)
    }

    @Public()
    @Post('wait')
    wait(@Req() req: Request, @Res() res: Response) {
        return this.forward(req, res)
    }

    @Public()
    @Post('result')
    result(@Req() req: Request, @Res() res: Response) {
        return this.forward(req, res)
    }

    @Public()
    @Post('release')
    release(@Req() req: Request, @Res() res: Response) {
        return this.forward(req, res)
    }

    private async applySettings(snapshot: AiSettingsSnapshot) {
        const on =
            !snapshot.envLocked &&
            snapshot.enabled &&
            !snapshot.disabledFeatures.includes(AiFeatureKey.AGENT_HELPER)
        this.agentHelperEnabled = on
        if (!on) {
            if (this.dropSessionsTimer) clearTimeout(this.dropSessionsTimer)
            this.dropSessionsTimer = setTimeout(() => this.dropAllSessions(), 60_000)
        } else if (this.dropSessionsTimer) {
            clearTimeout(this.dropSessionsTimer)
            this.dropSessionsTimer = null
        }
    }

    private async isAgentHelperOn(): Promise<boolean> {
        if (!this.aiSettings) return true
        if (!this.agentHelperEnabled) return false
        return this.aiSettings.isFeatureEnabled(AiFeatureKey.AGENT_HELPER)
    }

    private tokenFor(userId: string, requested: string) {
        const current = this.byUser.get(userId)
        if (current && this.sessions.has(current)) return current
        if (requested && this.canAdopt(userId, requested)) {
            this.bind(userId, requested)
            return requested
        }
        const token = randomBytes(32).toString('base64url')
        this.bind(userId, token)
        return token
    }

    private canAdopt(userId: string, token: string) {
        if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return false
        const existing = this.sessions.get(token)
        return !existing || existing.userId === userId
    }

    private bind(userId: string, token: string) {
        if (!this.sessions.has(token)) {
            const broker = new AgentHelperBroker(token, { access: 'account' })
            if (this.callLogs) {
                broker.setToolCallObserver((observation) => {
                    void this.callLogs?.append({
                        feature: AiFeatureKey.AGENT_HELPER,
                        userId,
                        model: observation.model,
                        client: observation.client,
                        httpMethod: 'POST',
                        route: `mcp:${observation.toolName}`,
                        outcome:
                            observation.outcome === 'success'
                                ? AiCallLogOutcome.SUCCESS
                                : observation.outcome === 'refused'
                                  ? AiCallLogOutcome.REFUSED
                                  : AiCallLogOutcome.ERROR,
                        statusCode: observation.statusCode,
                        durationMs: observation.durationMs,
                    })
                })
            }
            this.sessions.set(token, { userId, broker })
        }
        this.byUser.set(userId, token)
    }

    private replaceUser(userId: string) {
        const previous = this.byUser.get(userId)
        if (previous) this.drop(previous)
    }

    private drop(token: string) {
        const session = this.sessions.get(token)
        if (!session) return
        session.broker.close()
        this.sessions.delete(token)
        if (this.byUser.get(session.userId) === token) this.byUser.delete(session.userId)
    }

    private dropAllSessions() {
        for (const token of [...this.sessions.keys()]) {
            this.drop(token)
        }
    }

    private async forward(req: Request, res: Response) {
        const token = tokenFrom(req)
        const session = token ? this.sessions.get(token) : undefined
        if (!session) {
            res.status(401).json({ error: 'Unauthorized.' })
            return
        }
        if (!(await this.isAgentHelperOn())) {
            this.drop(token)
            res.status(401).json({ error: 'Unauthorized.' })
            return
        }
        const signal = abortWhenClosed(res)
        const response = await session.broker.handle({
            method: req.method,
            path: req.path,
            query: new URLSearchParams(token ? { token } : {}),
            host: req.headers.host || 'localhost',
            origin: header(req, 'origin'),
            site: header(req, 'sec-fetch-site'),
            headers: req.headers as Record<string, unknown>,
            body: req.body ?? null,
            signal,
        })
        write(res, response)
    }

    private async logAgentHelperRefusal(
        userId: string,
        httpMethod: string,
        route: string,
        req: Request,
    ) {
        if (!this.callLogs) return
        await this.callLogs.append({
            feature: AiFeatureKey.AGENT_HELPER,
            userId,
            model: this.callLogs.modelFromHeaders(req.headers as Record<string, unknown>) ?? 'unreported',
            client: this.callLogs.clientFromHeaders(req.headers as Record<string, unknown>),
            httpMethod,
            route,
            outcome: AiCallLogOutcome.REFUSED,
            statusCode: 403,
            durationMs: 0,
        })
    }
}

function tokenFrom(req: Request) {
    const token = req.query.token
    return typeof token === 'string' ? token : ''
}

function requestedToken(body: unknown) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) return ''
    const token = (body as { token?: unknown }).token
    return typeof token === 'string' ? token.trim() : ''
}

function header(req: Request, name: string) {
    const value = req.headers[name]
    return typeof value === 'string' ? value : undefined
}

function abortWhenClosed(res: Response) {
    const controller = new AbortController()
    res.on('close', () => {
        if (!res.writableEnded) controller.abort()
    })
    return controller.signal
}

function write(res: Response, response: HelperHttpResponse) {
    if (res.writableEnded) return
    res.status(response.status)
    res.setHeader('cache-control', 'no-store')
    if (response.body == null) {
        res.end()
        return
    }
    res.setHeader('content-type', 'application/json')
    res.send(response.body)
}