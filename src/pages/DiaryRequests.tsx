import { useState } from "react";
import { Link } from "react-router-dom";
import { useDiaryRequests } from "../hooks/useDiaries";
import { usePermission } from "../hooks/usePermission";
import { DIARY_PHYSICAL_STATUSES, PERMISSIONS, type DiaryPhysicalStatus, type DiaryRequest } from "../types";
import { formatDate } from "../utils/format";
import Table from "../components/common/Table";
import "./Inquiries.scss";
import "./DiaryRequests.scss";

export const DIARY_STATUS_LABELS: Record<DiaryPhysicalStatus, string> = {
  none: "미신청",
  requested: "신청됨",
  approved: "승인됨",
  printing: "인쇄중",
  sent: "발송됨",
  delivered: "배송완료",
  rejected: "반려",
};
export const BINDING_LABELS: Record<DiaryRequest["physical"]["binding"], string> = { spring: "스프링", perfect: "무선" };

const FILTERS: { value: DiaryPhysicalStatus | ""; label: string }[] = [{ value: "", label: "전체" }, ...DIARY_PHYSICAL_STATUSES.map((s) => ({ value: s, label: DIARY_STATUS_LABELS[s] }))];

export function DiaryStatusBadge({ status }: { status: DiaryPhysicalStatus }) {
  return <span className={`diary-badge diary-badge--${status}`}>{DIARY_STATUS_LABELS[status]}</span>;
}

export const requesterName = (r: DiaryRequest) => r.userId?.realName || r.userId?.name || "탈퇴한 사용자";

/** 다이어리 책으로 받기 신청 목록 */
export default function DiaryRequests() {
  const { hasPermission } = usePermission();
  const [status, setStatus] = useState<DiaryPhysicalStatus | "">("requested");
  const { data, isLoading, error } = useDiaryRequests(status);

  if (!hasPermission(PERMISSIONS.LETTERS_READ)) return <div className="error">권한이 없습니다</div>;

  const columns = [
    { key: "status", header: "상태", width: "100px", render: (r: DiaryRequest) => <DiaryStatusBadge status={r.physical.status} /> },
    {
      key: "title",
      header: "다이어리",
      render: (r: DiaryRequest) => (
        <Link to={`/diaries/${r._id}`} className="inq-link">
          {r.title} <span className="diary-muted">· {r.month}</span>
        </Link>
      ),
    },
    { key: "user", header: "신청자", width: "160px", render: requesterName },
    { key: "binding", header: "제본", width: "110px", render: (r: DiaryRequest) => `${BINDING_LABELS[r.physical.binding]} ${r.physical.copies}부` },
    { key: "requestedAt", header: "신청일", width: "120px", render: (r: DiaryRequest) => (r.physical.requestedAt ? formatDate(r.physical.requestedAt) : "-") },
  ];

  return (
    <div className="inquiries">
      <div className="inquiries__header">
        <h1 className="inquiries__title">다이어리 책 신청</h1>
        <div className="inquiries__filters" role="group" aria-label="상태 필터">
          {FILTERS.map((f) => (
            <button key={f.value} type="button" aria-pressed={status === f.value} className={`inquiries__filter ${status === f.value ? "inquiries__filter--on" : ""}`} onClick={() => setStatus(f.value)}>
              {f.label}
            </button>
          ))}
        </div>
      </div>
      {error ? (
        <div className="error">데이터를 불러오는데 실패했습니다</div>
      ) : (
        <Table columns={columns} data={data?.data ?? []} keyExtractor={(r) => r._id} loading={isLoading} emptyMessage="신청이 없습니다" />
      )}
      {(data?.data.length ?? 0) >= 200 && <p className="diary-muted">최근 200건까지만 보여요. 상태 필터로 좁혀 주세요.</p>}
    </div>
  );
}
