import { useTranslation } from "react-i18next";
import { Chip } from "@/components/base/badges/chip";
import type { CarStatus } from "@/features/bookings/availability";

const CHIP = { in_use: "rose", soon: "yellow", available: "lime" } as const;
const LABEL = { in_use: "status.inUse", soon: "status.soon", available: "status.available" } as const;

export function StatusChip({ status }: { status: CarStatus }) {
  const { t } = useTranslation();
  return <Chip color={CHIP[status.kind]}>{t(LABEL[status.kind])}</Chip>;
}
