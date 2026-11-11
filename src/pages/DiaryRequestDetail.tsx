import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useDiaryRequests, useUpdateDiaryPhysical } from "../hooks/useDiaries";
import { getDiaryPrintLink } from "../api/diaries";
import { usePermission } from "../hooks/usePermission";
import { DIARY_PHYSICAL_STATUSES, PERMISSIONS, type DiaryPhysicalStatus, type DiaryRequest } from "../types";
import { formatDateTime } from "../utils/format";
import Button from "../components/common/Button";
import Select from "../components/common/Select";
import Textarea from "../components/common/Textarea";
import Loading from "../components/common/Loading";
import { notify } from "../components/common/Notice";
import { BINDING_LABELS, DIARY_STATUS_LABELS, DiaryStatusBadge, requesterName } from "./DiaryRequests";
import "./Inquiries.scss";
import "./DiaryRequests.scss";

const APP_URL = import.meta.env.VITE_APP_URL || "https://letter.seoul.kr";
/** 백엔드 jobs/privacyRetention PURGED 값 */
const PURGED = "파기됨";
const NOTES_MAX = 500;

export default function DiaryRequestDetail() {
  const { id } = useParams<{ id: string }>();
  // ponytail: 단건 조회 API 가 없어 전체 목록(최근 200건)에서 찾는다. 더 오래된 신청은 못 연다 → GET admin/diaries/:id 생기면 교체
  const { data, isLoading } = useDiaryRequests("");

  if (isLoading) return <Loading />;
  const r = data?.data.find((d) => d._id === id);
  if (!r) return <div className="error">신청을 찾을 수 없습니다</div>;

  const a = r.physical.address;
  const purged = a?.address1 === PURGED;

  return (
    <div className="inquiries">
      <Link to="/diaries" className="inquiries__back">
        ← 목록으로
      </Link>
      <div className="inq-card">
        <div className="inq-card__meta">
          <DiaryStatusBadge status={r.physical.status} />
          <span>{requesterName(r)}</span>
          {r.userId?.email && <span>{r.userId.email}</span>}
          {r.physical.requestedAt && <span>신청 {formatDateTime(r.physical.requestedAt)}</span>}
          {r.physical.updatedAt && <span>변경 {formatDateTime(r.physical.updatedAt)}</span>}
        </div>
        <h1 className="inq-card__title">
          {r.title} <span className="diary-muted">· {r.month}</span>
        </h1>
        <dl className="diary-dl">
          <dt>제본</dt>
          <dd>{BINDING_LABELS[r.physical.binding]}</dd>
          <dt>부수</dt>
          <dd>{r.physical.copies}부</dd>
          <dt>다이어리</dt>
          <dd>{r.status === "closed" ? "잠김" : "작성 중"}</dd>
        </dl>
        <PrintLinkButton id={r._id} />
      </div>

      <section className="inq-card" aria-labelledby="diary-address">
        <h2 id="diary-address" className="inq-card__subtitle">
          배송지
        </h2>
        {!a ? (
          <p className="diary-muted">배송지가 없습니다</p>
        ) : purged ? (
          <p className="diary-muted">파기됨 (보관 기간이 지나 지웠습니다)</p>
        ) : (
          <dl className="diary-dl">
            <dt>받는 사람</dt>
            <dd>{a.name}</dd>
            <dt>연락처</dt>
            <dd>{a.phone || "-"}</dd>
            <dt>주소</dt>
            <dd>
              ({a.zipCode}) {a.address1} {a.address2}
            </dd>
            <dt>배송 메모</dt>
            <dd>{a.memo || "-"}</dd>
          </dl>
        )}
      </section>

      <PhysicalForm key={`${r.physical.status}|${r.physical.notes ?? ""}`} r={r} />
    </div>
  );
}

/** 클릭 직후 창을 먼저 열어 팝업 차단을 피하고, 토큰을 받으면 그 창을 인쇄 화면으로 보낸다 */
function PrintLinkButton({ id }: { id: string }) {
  const { hasPermission } = usePermission();
  const [busy, setBusy] = useState(false);
  // 백엔드 print-link 는 LETTERS_WRITE 가 필요하다(adminRoutes). 읽기 전용 관리자에게는 버튼을 안 보인다
  if (!hasPermission(PERMISSIONS.LETTERS_WRITE)) return null;
  const open = async () => {
    const w = window.open("", "_blank");
    if (w) w.opener = null;
    setBusy(true);
    try {
      const { data } = await getDiaryPrintLink(id);
      const url = `${APP_URL}/diary/${id}/print?t=${encodeURIComponent(data.token)}`;
      if (w) w.location.href = url;
      else window.open(url, "_blank", "noopener");
    } catch {
      w?.close();
      notify("인쇄 링크를 만들지 못했습니다.", "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <Button type="button" variant="secondary" loading={busy} onClick={open}>
        인쇄 화면 열기 (15분 링크)
      </Button>
    </div>
  );
}

function PhysicalForm({ r }: { r: DiaryRequest }) {
  const { hasPermission } = usePermission();
  const canWrite = hasPermission(PERMISSIONS.LETTERS_WRITE);
  const save = useUpdateDiaryPhysical();
  const [status, setStatus] = useState<DiaryPhysicalStatus>(r.physical.status);
  const [notes, setNotes] = useState(r.physical.notes ?? "");
  const dirty = status !== r.physical.status || notes !== (r.physical.notes ?? "");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await save.mutateAsync({ id: r._id, status, notes });
      notify("저장했습니다.");
    } catch {
      notify("저장에 실패했습니다.", "error");
    }
  };

  return (
    <form className="inq-card" onSubmit={submit}>
      <h2 className="inq-card__subtitle">처리</h2>
      <Select
        label="상태"
        aria-label="상태"
        value={status}
        disabled={!canWrite}
        onChange={(e) => setStatus(e.target.value as DiaryPhysicalStatus)}
        options={DIARY_PHYSICAL_STATUSES.map((s) => ({ value: s, label: DIARY_STATUS_LABELS[s] }))}
      />
      {status === "rejected" && r.physical.status !== "rejected" && <p className="diary-muted">반려하면 다이어리 잠금이 풀려 사용자가 다시 쓸 수 있어요.</p>}
      <Textarea
        label={`메모 (${notes.length}/${NOTES_MAX})`}
        aria-label="메모"
        helperText="사용자에게도 보여요."
        rows={4}
        value={notes}
        maxLength={NOTES_MAX}
        disabled={!canWrite}
        onChange={(e) => setNotes(e.target.value)}
      />
      {canWrite && (
        <div className="inq-card__actions">
          <Button type="submit" loading={save.isPending} disabled={!dirty}>
            저장
          </Button>
        </div>
      )}
    </form>
  );
}
