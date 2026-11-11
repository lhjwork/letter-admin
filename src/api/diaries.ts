import { apiClient } from "./client";
import type { ApiResponse, DiaryPhysical, DiaryPhysicalStatus, DiaryRequest } from "../types";

/** 최근 신청 순 최대 200건(백엔드 제한), 페이지네이션 없음 */
export const getDiaryRequests = (status: DiaryPhysicalStatus | "") =>
  apiClient.get("admin/diaries/physical-requests", { searchParams: status ? { status } : {} }).json<ApiResponse<DiaryRequest[]>>();

export const updateDiaryPhysical = (id: string, body: { status?: DiaryPhysicalStatus; notes?: string }) =>
  apiClient.patch(`admin/diaries/${id}/physical`, { json: body }).json<ApiResponse<DiaryPhysical>>();

/** 커뮤니티 인쇄 화면을 소유자 세션 없이 여는 15분 토큰 */
export const getDiaryPrintLink = (id: string) => apiClient.post(`admin/diaries/${id}/print-link`).json<ApiResponse<{ token: string; expiresIn: number }>>();
