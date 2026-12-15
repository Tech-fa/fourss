export const ACTIONS_GUIDE = `Actions (one engine for every register).

Raise an action. POST /actions with parentType, parentId, description, assigneeUserId, verifierUserId, dueDate (optional ms), priority (low | medium | high, default medium), hierarchyLevel (elimination | substitution | engineering | administrative | ppe), hierarchyJustification when admin or PPE is the only control on a high-risk source. verifierUserId is required and must not be the same as assigneeUserId. You need immediate_actions:create on the parent's team and read on the parent register (see parent-types via GET /actions/parent-types).

List actions on a record. GET /actions?parentType=<type>&parentId=<id>.

Hand over for verification. The owner calls PUT /actions/:id/status with status ready_for_verification when work is done.

Verify. Only the designated verifier (not the owner) calls PUT /actions/:id/verify with outcome verified and verificationNote (at least 10 characters describing evidence seen), or outcome rejected with rejectionExplanation.

Non-conformity and risk screens still expose their legacy immediate-actions paths; those follow the same rules and now require verifier_id on create.`