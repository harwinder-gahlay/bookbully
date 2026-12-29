import type { MemberRow } from "@/types/domain";

export type FunctionReturns = { admin_members: { total: number; rows: MemberRow[] } };
