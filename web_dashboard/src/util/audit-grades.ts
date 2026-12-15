import type { AuditFindingGrade } from '@/util/interfaces'

export function gradeDisplayName(
    grade: Pick<AuditFindingGrade, 'code' | 'name' | 'isDefault'>,
    translate: (key: string) => string
) {
    if (grade.isDefault) {
        const key = `audit.grades.${grade.code}`
        const localized = translate(key)
        if (localized !== key) return localized
    }
    return grade.name
}