import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as api from "../api/diaries";
import type { DiaryPhysicalStatus } from "../types";

const KEY = ["admin", "diary-requests"];

export const useDiaryRequests = (status: DiaryPhysicalStatus | "") => useQuery({ queryKey: [...KEY, status], queryFn: () => api.getDiaryRequests(status) });

export const useUpdateDiaryPhysical = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; status?: DiaryPhysicalStatus; notes?: string }) => api.updateDiaryPhysical(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
};
