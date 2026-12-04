import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardActionArea,
  Chip,
  CircularProgress,
  Container,
  Stack,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { getFacilityDashboard } from "../api/get-facility-dashboard";
import { AvailabilityEditDialog } from "../components/AvailabilityEditDialog";
import { PricingEditDialog } from "../components/PricingEditDialog";
import type { FacilityDashboardResponse } from "../types/facility";
import { RequirementEditDialog } from "../components/RequirementEditDialog";
import { FacilityEditDialog } from "../components/FacilityEditDialog";
import { MedicalCapabilitiesEditDialog } from "../components/MedicalCapabilitiesEditDialog";
import { getFacilityMedicalCapabilities } from "../api/get-facility-medical-capabilities";
import type { FacilityMedicalCapability } from "../types/facility-medical-capability";

/**
 * 問い合わせステータスを画面表示用の日本語へ変換する。
 */
function getInquiryStatusLabel(status: string): string {
  switch (status) {
    case "OPEN":
      return "未対応";

    case "IN_PROGRESS":
      return "対応中";

    case "ANSWERED":
      return "回答済み";

    case "CLOSED":
      return "完了";

    case "CANCELLED":
      return "キャンセル";

    default:
      return status;
  }
}

/**
 * 問い合わせステータスに応じたChipの色を返す。
 */
function getInquiryStatusColor(
  status: string,
):
  | "default"
  | "primary"
  | "secondary"
  | "error"
  | "info"
  | "success"
  | "warning" {
  switch (status) {
    case "OPEN":
      return "warning";

    case "IN_PROGRESS":
      return "info";

    case "ANSWERED":
      return "success";

    case "CLOSED":
      return "default";

    case "CANCELLED":
      return "error";

    default:
      return "default";
  }
}

/**
 * ISO形式の日時を日本向けの表示へ変換する。
 *
 * @param value ISO形式の日時文字列
 * @returns 日本向けに整形した日時
 */
function formatDateTime(value: string | null): string {
  if (!value) {
    return "未更新";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "日時不明";
  }

  return new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getAvailabilityLabel(status: string | null | undefined): string {
  switch (status) {
    case "AVAILABLE":
      return "空きあり";
    case "FEW":
      return "残りわずか";
    case "FULL":
      return "満床";
    case "CONSULTATION":
      return "要相談";
    case "SUSPENDED":
      return "受入停止";
    case "UNKNOWN":
      return "不明";
    case null:
    case undefined:
      return "未登録";
    default:
      return "状態不明";
  }
}

function getAvailabilityColor(status: string | null | undefined) {
  switch (status) {
    case "AVAILABLE":
      return "success";
    case "FEW":
    case "CONSULTATION":
      return "warning";
    case "FULL":
    case "SUSPENDED":
      return "error";
    default:
      return "default";
  }
}

interface FacilityDashboardPageProps {
  facilityId: string;
}

/**
 * 施設職員向けダッシュボード画面。
 *
 * 所属施設の施設情報・空き状況・料金・受入条件・
 * 問い合わせサマリーを表示する。
 */
export function FacilityDashboardPage({
  facilityId,
}: FacilityDashboardPageProps) {
  /**
   * 画面遷移用。
   */
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState<FacilityDashboardResponse | null>(
    null,
  );

  const [isLoading, setIsLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  /**
   * 空き状況編集ダイアログの表示状態。
   */
  const [isAvailabilityDialogOpen, setIsAvailabilityDialogOpen] =
    useState(false);

  /**
   * 料金編集ダイアログの表示状態。
   */
  const [isPricingDialogOpen, setIsPricingDialogOpen] = useState(false);

  const [isRequirementDialogOpen, setIsRequirementDialogOpen] = useState(false);

  const [isFacilityDialogOpen, setIsFacilityDialogOpen] = useState(false);

  const [isMedicalCapabilitiesDialogOpen, setIsMedicalCapabilitiesDialogOpen] =
    useState(false);

  const [medicalCapabilities, setMedicalCapabilities] = useState<
    FacilityMedicalCapability[]
  >([]);

  const [isMedicalCapabilitiesLoading, setIsMedicalCapabilitiesLoading] =
    useState(true);

  const [medicalCapabilitiesError, setMedicalCapabilitiesError] = useState<
    string | null
  >(null);

  /**
   * 初回表示・facilityId変更時に
   * ダッシュボード情報を取得する。
   */
  useEffect(() => {
    let cancelled = false;

    getFacilityDashboard(facilityId)
      .then((response) => {
        if (cancelled) {
          return;
        }

        setDashboard(response);
        setError(null);
      })
      .catch((error) => {
        if (cancelled) {
          return;
        }

        console.error("施設ダッシュボードの取得に失敗しました。", error);

        setError("施設ダッシュボードの取得に失敗しました。");
      })
      .finally(() => {
        if (cancelled) {
          return;
        }

        setIsLoading(false);
      });

    /**
     * コンポーネント破棄後に
     * state更新しないようにする。
     */
    return () => {
      cancelled = true;
    };
  }, [facilityId]);

  useEffect(() => {
    let cancelled = false;

    getFacilityMedicalCapabilities(facilityId)
      .then((response) => {
        if (cancelled) return;

        setMedicalCapabilities(response);
        setMedicalCapabilitiesError(null);
      })
      .catch((error) => {
        if (cancelled) return;

        console.error("医療対応情報の取得に失敗しました。", error);
        setMedicalCapabilitiesError("医療対応情報の取得に失敗しました。");
      })
      .finally(() => {
        if (cancelled) return;

        setIsMedicalCapabilitiesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [facilityId]);

  /**
   * 編集後などにダッシュボードを再取得する。
   */
  const refreshDashboard = async () => {
    try {
      const response = await getFacilityDashboard(facilityId);

      setDashboard(response);
      setError(null);
    } catch (error) {
      console.error("施設ダッシュボードの再取得に失敗しました。", error);

      setError("施設ダッシュボードの再取得に失敗しました。");
    }
  };

  /**
   * 医療対応情報を再取得する。
   */
  const refreshMedicalCapabilities = async () => {
    try {
      const response = await getFacilityMedicalCapabilities(facilityId);

      setMedicalCapabilities(response);
      setMedicalCapabilitiesError(null);
    } catch (error) {
      console.error("医療対応情報の再取得に失敗しました。", error);

      setMedicalCapabilitiesError("医療対応情報の再取得に失敗しました。");
    }
  };

  /**
   * 読み込み中。
   */
  if (isLoading) {
    return (
      <Box
        sx={{
          minHeight: "50vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  /**
   * API取得失敗。
   */
  if (error) {
    return (
      <Container
        sx={{
          py: 4,
        }}
      >
        <Alert severity="error">{error}</Alert>
      </Container>
    );
  }

  /**
   * ダッシュボード情報が存在しない場合。
   */
  if (!dashboard) {
    return (
      <Container
        sx={{
          py: 4,
        }}
      >
        <Alert severity="warning">施設情報を取得できませんでした。</Alert>
      </Container>
    );
  }

  const { facility, completion, inquirySummary } = dashboard;
  const registeredCount = [
    completion.availability,
    completion.pricing,
    completion.requirement,
  ].filter(Boolean).length;

  const summaryCards = [
    {
      title: "空き状況",
      value: getAvailabilityLabel(facility.availability?.status),
      unit: "",
      icon: "🛏️",
      background: "primary.light",
      description: "空き状況を編集する →",
      action: () => setIsAvailabilityDialogOpen(true),
    },
    {
      title: "未完了問い合わせ",
      value: inquirySummary.openCount,
      unit: "件",
      icon: "💬",
      background: "info.light",
      description: "未対応・対応中を確認 →",
      action: () => navigate(`/inquiries?status=OPEN,IN_PROGRESS&facilityId=${encodeURIComponent(facilityId)}`),
    },
    {
      title: "未返信問い合わせ",
      value: inquirySummary.unansweredCount,
      unit: "件",
      icon: "🕐",
      background: "warning.light",
      description: "返信待ちを確認 →",
      action: () => navigate(`/inquiries?status=OPEN,IN_PROGRESS&unanswered=true&facilityId=${encodeURIComponent(facilityId)}`),
    },
    {
      title: "情報登録状況",
      value: `${registeredCount} / 3`,
      unit: "",
      icon: "✅",
      background: "success.light",
      description: "空き状況・料金・受入条件",
      action: null,
    },
  ] as const;

  return (
    <>
      <Container maxWidth="xl" sx={{ py: { xs: 3, md: 4 } }}>
        <Stack spacing={3}>
          {/* ウェルカムエリア */}
          <Box
            sx={{
              position: "relative",
              overflow: "hidden",
              p: { xs: 3, md: 4 },
              borderRadius: 5,
              background:
                "linear-gradient(135deg, #EEF2FF 0%, #FFF1EC 55%, #E8F7F5 100%)",
            }}
          >
            <Box
              aria-hidden="true"
              sx={{
                position: "absolute",
                top: -40,
                right: -20,
                width: 150,
                height: 150,
                borderRadius: "50%",
                bgcolor: "rgba(255, 255, 255, 0.55)",
              }}
            />
            <Box
              sx={{ position: "relative", zIndex: 1, overflowWrap: "anywhere" }}
            >
              <Typography
                variant="body2"
                sx={{ mb: 1, fontWeight: 700, color: "primary.main" }}
              >
                FACILITY STAFF
              </Typography>
              <Typography variant="h4" component="h1" gutterBottom>
                施設ダッシュボード
              </Typography>
              <Typography variant="h6" sx={{ mb: 1 }}>
                {facility.name}
              </Typography>
              <Typography color="text.secondary">
                施設情報の更新や問い合わせ状況をここからまとめて確認できます。
              </Typography>
            </Box>
          </Box>

          {/* 施設運営状況 */}
          <Box>
            <Typography variant="h6" component="h2" sx={{ mb: 2 }}>
              施設運営状況
            </Typography>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "repeat(2, minmax(0, 1fr))",
                  lg: "repeat(4, minmax(0, 1fr))",
                },
                gap: 2,
              }}
            >
              {summaryCards.map((item) => {
                const content = (
                  <CardContent sx={{ p: 2.5 }}>
                    <Stack spacing={2}>
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 1,
                        }}
                      >
                        <Typography sx={{ fontWeight: 700 }}>
                          {item.title}
                        </Typography>
                        <Box
                          aria-hidden="true"
                          sx={{
                            width: 38,
                            height: 38,
                            flexShrink: 0,
                            display: "grid",
                            placeItems: "center",
                            borderRadius: 2.5,
                            bgcolor: "rgba(255, 255, 255, 0.72)",
                            fontSize: 19,
                          }}
                        >
                          {item.icon}
                        </Box>
                      </Box>
                      <Box>
                        <Typography
                          component="span"
                          sx={{
                            fontSize:
                              item.title === "空き状況" ? "1.5rem" : "2.25rem",
                            fontWeight: 800,
                            lineHeight: 1.2,
                          }}
                        >
                          {item.value}
                        </Typography>
                        {item.unit && (
                          <Typography
                            component="span"
                            sx={{ ml: 0.5, color: "text.secondary" }}
                          >
                            {item.unit}
                          </Typography>
                        )}
                      </Box>
                      <Typography variant="body2" color="text.secondary">
                        {item.description}
                      </Typography>
                    </Stack>
                  </CardContent>
                );
                return (
                  <Card
                    key={item.title}
                    elevation={0}
                    sx={{
                      bgcolor: item.background,
                      height: "100%",
                      borderRadius: 3,
                      minWidth: 0,
                      boxShadow: "none",
                    }}
                  >
                    {item.action ? (
                      <CardActionArea
                        onClick={item.action}
                        sx={{ height: "100%", borderRadius: "inherit" }}
                      >
                        {content}
                      </CardActionArea>
                    ) : (
                      content
                    )}
                  </Card>
                );
              })}
            </Box>
          </Box>

          {/* 最近の問い合わせ */}
          <Card>
            <CardContent sx={{ p: { xs: 3, md: 3.5 } }}>
              <Stack spacing={2}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 2,
                  }}
                >
                  <Typography variant="h6" component="h2">
                    💬 最近の問い合わせ
                  </Typography>
                  <Button
                    variant="outlined"
                    onClick={() => navigate("/inquiries")}
                  >
                    問い合わせ一覧を見る
                  </Button>
                </Box>
                {inquirySummary.recentInquiries.length === 0 ? (
                  <Typography color="text.secondary">
                    問い合わせはありません。
                  </Typography>
                ) : (
                  <Stack spacing={2}>
                    {inquirySummary.recentInquiries.map((inquiry) => (
                      <Card
                        key={inquiry.inquiryId}
                        variant="outlined"
                        sx={{ borderRadius: 3, boxShadow: "none" }}
                      >
                        <CardActionArea
                          onClick={() =>
                            navigate(`/inquiries/${inquiry.inquiryId}`)
                          }
                          sx={{
                            p: { xs: 2, md: 2.5 },
                            "&:hover": { bgcolor: "primary.light" },
                            "&.Mui-focusVisible": {
                              outline: "2px solid",
                              outlineColor: "primary.main",
                              outlineOffset: -2,
                            },
                          }}
                        >
                          <Stack spacing={1}>
                            <Box
                              sx={{
                                display: "flex",
                                flexDirection: { xs: "column", sm: "row" },
                                alignItems: { xs: "flex-start", sm: "center" },
                                justifyContent: "space-between",
                                gap: 1,
                              }}
                            >
                              <Typography
                                sx={{
                                  fontWeight: 700,
                                  minWidth: 0,
                                  overflowWrap: "anywhere",
                                }}
                              >
                                {inquiry.subject}
                              </Typography>
                              <Chip
                                label={getInquiryStatusLabel(inquiry.status)}
                                color={getInquiryStatusColor(inquiry.status)}
                                size="small"
                              />
                            </Box>
                            <Typography variant="body2" color="text.secondary">
                              🕐 {formatDateTime(inquiry.lastMessageAt)}
                            </Typography>
                            <Typography variant="body2" color="primary.main">
                              詳細を見る →
                            </Typography>
                          </Stack>
                        </CardActionArea>
                      </Card>
                    ))}
                  </Stack>
                )}
              </Stack>
            </CardContent>
          </Card>

          <Typography variant="h6" component="h2">
            施設情報管理
          </Typography>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "repeat(2, minmax(0, 1fr))",
              },
              gap: 3,
            }}
          >
            {/* 施設基本情報 */}
            <Card sx={{ height: "100%", minWidth: 0 }}>
              <CardContent
                sx={{ p: { xs: 3, md: 3.5 }, overflowWrap: "anywhere" }}
              >
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    flexWrap: "wrap",
                    gap: 2,
                  }}
                >
                  <Box>
                    <Typography variant="h6" component="h3" gutterBottom>
                      🏢 施設基本情報
                    </Typography>

                    <Typography sx={{ fontWeight: 700 }}>
                      {facility.name}
                    </Typography>
                    <Typography color="text.secondary">
                      {facility.facilityType.name}
                    </Typography>

                    <Typography color="text.secondary">
                      {facility.address ?? "住所未登録"}
                    </Typography>

                    <Typography color="text.secondary">
                      エリア：
                      {facility.area}
                    </Typography>

                    <Typography color="text.secondary">
                      電話番号：
                      {facility.phone ?? "未登録"}
                    </Typography>

                    {facility.description && (
                      <Typography
                        sx={{
                          mt: 2,
                        }}
                      >
                        {facility.description}
                      </Typography>
                    )}
                  </Box>

                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => setIsFacilityDialogOpen(true)}
                  >
                    編集
                  </Button>
                </Box>
              </CardContent>
            </Card>
            {/* 空き状況 */}
            <Card sx={{ height: "100%", minWidth: 0 }}>
              <CardContent
                sx={{ p: { xs: 3, md: 3.5 }, overflowWrap: "anywhere" }}
              >
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 1,
                    mb: 2,
                  }}
                >
                  <Typography variant="h6" component="h3">
                    🛏️ 空き状況
                  </Typography>

                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => setIsAvailabilityDialogOpen(true)}
                  >
                    編集
                  </Button>
                </Box>

                {facility.availability ? (
                  <Stack spacing={1}>
                    <Box>
                      <Chip
                        label={getAvailabilityLabel(
                          facility.availability.status,
                        )}
                        color={getAvailabilityColor(
                          facility.availability.status,
                        )}
                        size="small"
                      />
                    </Box>

                    <Typography>
                      空き数：
                      {facility.availability.availableCount ?? "-"}床
                    </Typography>

                    <Typography>
                      入居可能日：
                      {facility.availability.availableFrom ?? "-"}
                    </Typography>

                    {facility.availability.note && (
                      <Typography color="text.secondary">
                        {facility.availability.note}
                      </Typography>
                    )}
                  </Stack>
                ) : (
                  <Alert severity="warning">
                    空き状況が登録されていません。
                  </Alert>
                )}
              </CardContent>
            </Card>
            {/* 料金 */}
            <Card sx={{ height: "100%", minWidth: 0 }}>
              <CardContent
                sx={{ p: { xs: 3, md: 3.5 }, overflowWrap: "anywhere" }}
              >
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 1,
                    mb: 2,
                  }}
                >
                  <Typography variant="h6" component="h3">
                    💴 料金情報
                  </Typography>

                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => setIsPricingDialogOpen(true)}
                  >
                    編集
                  </Button>
                </Box>

                {facility.pricing ? (
                  <Stack spacing={1}>
                    <Typography>
                      月額：
                      {facility.pricing.monthlyCostMin?.toLocaleString() ?? "-"}
                      円 〜{" "}
                      {facility.pricing.monthlyCostMax?.toLocaleString() ?? "-"}
                      円
                    </Typography>

                    <Typography>
                      入居一時金：
                      {facility.pricing.entranceFee?.toLocaleString() ?? "-"}円
                    </Typography>

                    {facility.pricing.note && (
                      <Typography color="text.secondary">
                        {facility.pricing.note}
                      </Typography>
                    )}
                  </Stack>
                ) : (
                  <Alert severity="warning">
                    料金情報が登録されていません。
                  </Alert>
                )}
              </CardContent>
            </Card>
            {/* 受入条件 */}
            <Card sx={{ height: "100%", minWidth: 0 }}>
              <CardContent
                sx={{ p: { xs: 3, md: 3.5 }, overflowWrap: "anywhere" }}
              >
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 1,
                    mb: 2,
                  }}
                >
                  <Typography variant="h6" component="h3">
                    📋 受入条件
                  </Typography>

                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => setIsRequirementDialogOpen(true)}
                  >
                    編集
                  </Button>
                </Box>

                {facility.requirement ? (
                  <Stack spacing={1}>
                    <Typography>
                      要介護度：
                      {facility.requirement.minCareLevel ?? "-"}〜
                      {facility.requirement.maxCareLevel ?? "-"}
                    </Typography>

                    <Typography>
                      認知症：
                      {facility.requirement.dementiaAccepted
                        ? "対応可"
                        : "対応不可"}
                    </Typography>

                    <Typography>
                      医療ケア：
                      {facility.requirement.medicalCareAccepted
                        ? "対応可"
                        : "対応不可"}
                    </Typography>

                    <Typography>
                      車椅子：
                      {facility.requirement.wheelchairAccepted
                        ? "対応可"
                        : "対応不可"}
                    </Typography>

                    <Typography>
                      看取り：
                      {facility.requirement.endOfLifeCare
                        ? "対応可"
                        : "対応不可"}
                    </Typography>

                    {facility.requirement.note && (
                      <Typography color="text.secondary">
                        {facility.requirement.note}
                      </Typography>
                    )}
                  </Stack>
                ) : (
                  <Alert severity="warning">
                    受入条件が登録されていません。
                  </Alert>
                )}
              </CardContent>
            </Card>
          </Box>
          {/* 医療対応情報 */}
          <Card sx={{ height: "100%", minWidth: 0 }}>
            <CardContent
              sx={{ p: { xs: 3, md: 3.5 }, overflowWrap: "anywhere" }}
            >
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 2,
                  mb: 2,
                }}
              >
                <Typography variant="h6" component="h3">
                  🩺 医療対応情報
                </Typography>

                <Button
                  variant="outlined"
                  size="small"
                  onClick={() => setIsMedicalCapabilitiesDialogOpen(true)}
                >
                  編集
                </Button>
              </Box>

              {isMedicalCapabilitiesLoading ? (
                <CircularProgress size={24} />
              ) : medicalCapabilitiesError ? (
                <Alert severity="error">{medicalCapabilitiesError}</Alert>
              ) : medicalCapabilities.length === 0 ? (
                <Alert severity="info">
                  医療対応情報はまだ登録されていません。
                </Alert>
              ) : (
                <Stack spacing={2}>
                  {medicalCapabilities.map((capability) => {
                    const statusLabel =
                      capability.status === "AVAILABLE"
                        ? "対応可能"
                        : capability.status === "CONSULTATION"
                          ? "要相談"
                          : "対応不可";

                    return (
                      <Box
                        key={capability.medicalConditionId}
                        sx={{
                          p: 2,
                          border: 1,
                          borderColor: "divider",
                          borderRadius: 1,
                        }}
                      >
                        <Box
                          sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 2,
                          }}
                        >
                          <Typography sx={{ fontWeight: 700 }}>
                            {capability.medicalCondition.name}
                          </Typography>

                          <Chip
                            label={statusLabel}
                            color={
                              capability.status === "AVAILABLE"
                                ? "success"
                                : capability.status === "CONSULTATION"
                                  ? "warning"
                                  : "error"
                            }
                            size="small"
                          />
                        </Box>

                        {capability.note && (
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ mt: 1 }}
                          >
                            {capability.note}
                          </Typography>
                        )}
                      </Box>
                    );
                  })}
                </Stack>
              )}
            </CardContent>
          </Card>
          {/* 登録状況：内訳を維持 */}
          <Card>
            <CardContent sx={{ p: { xs: 3, md: 3.5 } }}>
              <Typography variant="h6" component="h2" gutterBottom>
                情報登録状況
              </Typography>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
                sx={{ flexWrap: "wrap" }}
              >
                {[
                  { label: "空き状況", registered: completion.availability },
                  { label: "料金", registered: completion.pricing },
                  { label: "受入条件", registered: completion.requirement },
                ].map((item) => (
                  <Box
                    key={item.label}
                    sx={{ display: "flex", alignItems: "center", gap: 1 }}
                  >
                    <Typography>{item.label}</Typography>
                    <Chip
                      size="small"
                      label={item.registered ? "登録済み" : "未登録"}
                      color={item.registered ? "success" : "warning"}
                    />
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Container>

      {/* 空き状況編集ダイアログ */}
      <AvailabilityEditDialog
        open={isAvailabilityDialogOpen}
        facilityId={facilityId}
        availability={facility.availability}
        onClose={() => setIsAvailabilityDialogOpen(false)}
        onUpdated={() => {
          void refreshDashboard();
        }}
      />

      {/* 料金編集ダイアログ */}
      <PricingEditDialog
        open={isPricingDialogOpen}
        facilityId={facilityId}
        pricing={facility.pricing}
        onClose={() => setIsPricingDialogOpen(false)}
        onUpdated={() => {
          void refreshDashboard();
        }}
      />
      <RequirementEditDialog
        open={isRequirementDialogOpen}
        facilityId={facilityId}
        requirement={facility.requirement}
        onClose={() => setIsRequirementDialogOpen(false)}
        onUpdated={() => {
          void refreshDashboard();
        }}
      />
      <FacilityEditDialog
        open={isFacilityDialogOpen}
        facilityId={facilityId}
        facility={facility}
        onClose={() => setIsFacilityDialogOpen(false)}
        onUpdated={() => {
          void refreshDashboard();
        }}
      />
      <MedicalCapabilitiesEditDialog
        open={isMedicalCapabilitiesDialogOpen}
        facilityId={facilityId}
        onClose={() => setIsMedicalCapabilitiesDialogOpen(false)}
        onUpdated={() => {
          void refreshMedicalCapabilities();
        }}
      />
    </>
  );
}
