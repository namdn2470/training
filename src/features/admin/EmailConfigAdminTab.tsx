import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  Eye,
  History,
  Info,
  KeyRound,
  Mail,
  RotateCcw,
  Save,
  Send,
  Server,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DEFAULT_EMAIL_CONFIG,
  DEFAULT_REG_BODY_TEXT,
  DEFAULT_PAY_BODY_TEXT,
  convertPlainTextToHospitalEmailHtml,
  EmailConfig,
  EmailLog,
  EmailProvider,
  clearEmailLogs,
  getEmailConfig,
  getEmailLogs,
  renderEmailTemplate,
  saveEmailConfig,
  saveEmailLog,
  sendTestEmail,
} from "@/features/email/email-config";

export function EmailConfigAdminTab() {
  const [config, setConfig] = useState<EmailConfig>(getEmailConfig);
  const [logs, setLogs] = useState<EmailLog[]>(getEmailLogs);

  // Active template tab
  const [templateType, setTemplateType] = useState<"REG" | "PAY">("REG");

  // Test email modal
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [testEmail, setTestEmail] = useState("hocvien.test@gmail.com");
  const [testing, setTesting] = useState(false);

  // Preview log modal
  const [previewLog, setPreviewLog] = useState<EmailLog | null>(null);

  // Filter logs
  const [searchLog, setSearchLog] = useState("");

  useEffect(() => {
    const handleConfigUpdate = () => setConfig(getEmailConfig());
    const handleLogsUpdate = () => setLogs(getEmailLogs());

    window.addEventListener("hospital_email_config_updated", handleConfigUpdate);
    window.addEventListener("hospital_email_logs_updated", handleLogsUpdate);

    return () => {
      window.removeEventListener("hospital_email_config_updated", handleConfigUpdate);
      window.removeEventListener("hospital_email_logs_updated", handleLogsUpdate);
    };
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const sanitized = { ...config };
    if (sanitized.smtpHost.includes("@")) {
      sanitized.smtpHost = sanitized.smtpHost.includes("uniconhub.com") || sanitized.smtpHost.includes("unicomhub.com")
        ? "mail.privateemail.com"
        : "smtp.gmail.com";
      sanitized.smtpPort = sanitized.smtpHost === "mail.privateemail.com" ? 465 : 587;
      toast.info("Đã tự động chỉnh sửa Máy chủ SMTP về đúng tên máy chủ: " + sanitized.smtpHost);
    }
    setConfig(sanitized);
    saveEmailConfig(sanitized);
    toast.success("Đã lưu cấu hình email thành công!");
  };

  const handleReset = () => {
    setConfig(DEFAULT_EMAIL_CONFIG);
    saveEmailConfig(DEFAULT_EMAIL_CONFIG);
    toast.success("Đã khôi phục cấu hình email mặc định!");
  };

  const handleSendTest = async () => {
    if (!testEmail || !testEmail.includes("@")) {
      toast.error("Vui lòng nhập địa chỉ email hợp lệ");
      return;
    }
    if (
      config.provider === "GMAIL_SMTP" &&
      config.smtpUser &&
      !config.smtpUser.toLowerCase().endsWith("@gmail.com") &&
      !config.smtpUser.toLowerCase().endsWith("@googlemail.com")
    ) {
      toast.error(
        `⚠️ Tài khoản đăng nhập '${config.smtpUser}' không phải là địa chỉ @gmail.com. Vui lòng nhập địa chỉ @gmail.com của tài khoản Google đã tạo mã vào ô 'Tài khoản đăng nhập SMTP'.`,
      );
      return;
    }
    setTesting(true);
    try {
      const res = await sendTestEmail(testEmail, config);
      if (res.isRealSent || res.success) {
        toast.success(`🎉 Đã gửi email thử nghiệm thành công tới ${testEmail}! Hãy kiểm tra hộp thư đến (hoặc thư mục Spam).`);
        setTestModalOpen(false);
      } else if (res.isPlaceholderAuth) {
        toast.warning(
          "⚠️ Mật khẩu ứng dụng Gmail (App Password) chưa được cấu hình. Vui lòng nhập mã 16 ký tự tạo từ Google Account và bấm 'Lưu cấu hình Email' để gửi thư thật!",
        );
      } else {
        toast.error(`❌ Gửi email thất bại: ${res.error || "Lỗi xác thực SMTP Gmail"}`);
      }
    } catch (err: unknown) {
      toast.error("Gửi email thất bại: " + ((err as Error)?.message || ""));
    } finally {
      setTesting(false);
    }
  };

  const handleResendLog = async (log: EmailLog) => {
    try {
      const res = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config,
          to: log.toEmail,
          toName: log.toName,
          subject: log.subject,
          html: log.bodyHtml,
        }),
      });
      const data = await res.json();
      if (data.success) {
        saveEmailLog({
          toEmail: log.toEmail,
          toName: log.toName,
          subject: `[Gửi lại thành công] ${log.subject}`,
          bodyHtml: log.bodyHtml,
          applicationCode: log.applicationCode,
          type: log.type,
          status: "SUCCESS",
        });
        toast.success(`🎉 Đã gửi lại email thành công cho ${log.toEmail}!`);
      } else {
        saveEmailLog({
          toEmail: log.toEmail,
          toName: log.toName,
          subject: `[Gửi lại thất bại] ${log.subject}`,
          bodyHtml: log.bodyHtml,
          applicationCode: log.applicationCode,
          type: log.type,
          status: "FAILED",
          errorMessage: data.error,
        });
        toast.error(`❌ Gửi lại thất bại: ${data.error || "Lỗi kết nối máy chủ email"}`);
      }
    } catch (err: unknown) {
      toast.error("Không thể kết nối máy chủ gửi email: " + ((err as Error)?.message || ""));
    }
  };

  const filteredLogs = logs.filter(
    (l) =>
      l.toEmail.toLowerCase().includes(searchLog.toLowerCase()) ||
      l.toName.toLowerCase().includes(searchLog.toLowerCase()) ||
      (l.applicationCode && l.applicationCode.toLowerCase().includes(searchLog.toLowerCase())) ||
      l.subject.toLowerCase().includes(searchLog.toLowerCase()),
  );

  // Sample data for template preview
  const previewSampleData: Record<string, string> = {
    student_name: "Nguyễn Văn An",
    student_email: "nguyenvanan.bs@gmail.com",
    student_phone: "0912 345 678",
    application_code: "DK260828-001",
    class_name: "Bác sĩ thực hành chuyên khoa Bệnh Nhiệt đới (09 tháng)",
    class_code: "BS-NHIETDOI-09T",
    tuition_fee: "27.000.000 đ",
    bank_name: "ACB (Ngân hàng TMCP Á Châu)",
    bank_account: "44500077",
    account_name: "NGUYEN VAN NAM",
    payment_content: "HP DK260828-001",
    created_at: new Date().toLocaleString("vi-VN"),
    lookup_url: `${window.location.origin}/dang-ky/tra-cuu?code=DK260828-001`,
  };

  // Editor mode: TEXT (default) or HTML (advanced)
  const [editorMode, setEditorMode] = useState<"TEXT" | "HTML">("TEXT");

  const currentText = templateType === "REG"
    ? (config.regBodyText || DEFAULT_REG_BODY_TEXT)
    : (config.payBodyText || DEFAULT_PAY_BODY_TEXT);

  const currentHtml = templateType === "REG"
    ? config.regBodyHtml
    : config.payBodyHtml;

  const renderedPreviewHtml = renderEmailTemplate(
    editorMode === "TEXT"
      ? convertPlainTextToHospitalEmailHtml(currentText, templateType)
      : currentHtml,
    previewSampleData,
  );

  function handleTextChange(newText: string) {
    if (templateType === "REG") {
      setConfig({
        ...config,
        regBodyText: newText,
        regBodyHtml: convertPlainTextToHospitalEmailHtml(newText, "REG"),
      });
    } else {
      setConfig({
        ...config,
        payBodyText: newText,
        payBodyHtml: convertPlainTextToHospitalEmailHtml(newText, "PAY"),
      });
    }
  }

  function handleResetTemplateToDefault() {
    if (templateType === "REG") {
      handleTextChange(DEFAULT_REG_BODY_TEXT);
      toast.info("Đã nạp lại nội dung văn bản mẫu xác nhận đăng ký.");
    } else {
      handleTextChange(DEFAULT_PAY_BODY_TEXT);
      toast.info("Đã nạp lại nội dung văn bản mẫu biên nhận thanh toán.");
    }
  }

  return (
    <div className="space-y-6">
      {/* Banner giới thiệu tính năng */}
      <div className="flex flex-col gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-3 text-primary">
            <Mail className="size-6" />
          </div>
          <div>
            <h3 className="font-bold text-sm sm:text-base text-foreground">
              Cấu hình Máy chủ Email & Gửi Thông báo Tự động
            </h3>
            <p className="text-xs text-muted-foreground">
              Tự động gửi email xác nhận hồ sơ, hướng dẫn chuyển khoản VietQR và biên nhận thanh toán ngay khi học viên đăng ký trực tuyến.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setTestModalOpen(true)}
            className="gap-1.5 text-xs border-primary/40 bg-card hover:bg-accent"
          >
            <Send className="size-3.5 text-primary" />
            Gửi email thử nghiệm
          </Button>
        </div>
      </div>

      <Tabs defaultValue="server" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 max-w-lg">
          <TabsTrigger value="server" className="gap-1.5 text-xs font-semibold">
            <Server className="size-3.5" /> Máy chủ SMTP
          </TabsTrigger>
          <TabsTrigger value="templates" className="gap-1.5 text-xs font-semibold">
            <Sparkles className="size-3.5" /> Mẫu Email & Preview
          </TabsTrigger>
          <TabsTrigger value="logs" className="gap-1.5 text-xs font-semibold">
            <History className="size-3.5" /> Lịch sử gửi ({logs.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: CẤU HÌNH MÁY CHỦ SMTP / GMAIL */}
        <TabsContent value="server">
          <form onSubmit={handleSave}>
            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base">Thông số Máy chủ Gửi Email (SMTP / Gmail)</CardTitle>
                    <CardDescription className="text-xs">
                      Kết nối dịch vụ gửi email chính thức của Bệnh viện (Gmail, Microsoft 365, hoặc SMTP riêng).
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="email-active-switch" className="text-xs font-semibold">
                      Tự động gửi email:
                    </Label>
                    <Switch
                      id="email-active-switch"
                      checked={config.isEnabled}
                      onCheckedChange={(checked) => setConfig({ ...config, isEnabled: checked })}
                    />
                    <Badge variant={config.isEnabled ? "default" : "secondary"}>
                      {config.isEnabled ? "Đang Bật" : "Tạm Tắt"}
                    </Badge>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Dịch vụ gửi Email (Provider)</Label>
                    <select
                      value={config.provider}
                      onChange={(e) => {
                        const val = e.target.value as EmailProvider;
                        if (val === "GMAIL_SMTP") {
                          setConfig({
                            ...config,
                            provider: val,
                            smtpHost: "smtp.gmail.com",
                            smtpPort: 587,
                          });
                        } else if (val === "OFFICE365") {
                          setConfig({
                            ...config,
                            provider: val,
                            smtpHost: "smtp.office365.com",
                            smtpPort: 587,
                          });
                        } else if ((val as string) === "PRIVATE_EMAIL") {
                          setConfig({
                            ...config,
                            provider: "CUSTOM_SMTP",
                            smtpHost: "mail.privateemail.com",
                            smtpPort: 465,
                          });
                        } else {
                          setConfig({
                            ...config,
                            provider: val,
                          });
                        }
                      }}
                      className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs focus:outline-hidden focus:ring-1 focus:ring-ring"
                    >
                      <option value="GMAIL_SMTP">Google Gmail (smtp.gmail.com - Khuyên dùng)</option>
                      <option value="PRIVATE_EMAIL">Namecheap PrivateEmail (mail.privateemail.com cho @uniconhub.com)</option>
                      <option value="OFFICE365">Microsoft Office 365 / Outlook</option>
                      <option value="CUSTOM_SMTP">Máy chủ SMTP Bệnh viện (Custom SMTP)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Tên hiển thị người gửi (From Name)</Label>
                    <Input
                      value={config.fromName}
                      onChange={(e) => setConfig({ ...config, fromName: e.target.value })}
                      placeholder="Trung tâm Đào tạo - BVĐK Trung ương Cần Thơ"
                      className="h-9 text-xs"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Máy chủ SMTP (Host)</Label>
                    <Input
                      value={config.smtpHost}
                      onChange={(e) => setConfig({ ...config, smtpHost: e.target.value })}
                      placeholder="smtp.gmail.com"
                      className="h-9 text-xs font-mono"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Cổng SMTP (Port)</Label>
                    <Input
                      type="number"
                      value={config.smtpPort}
                      onChange={(e) => setConfig({ ...config, smtpPort: Number(e.target.value) || 587 })}
                      placeholder="587 hoặc 465"
                      className="h-9 text-xs font-mono"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Địa chỉ Email người gửi hiển thị (From Email)</Label>
                    <Input
                      type="email"
                      value={config.fromEmail}
                      onChange={(e) => setConfig({ ...config, fromEmail: e.target.value, replyTo: e.target.value })}
                      placeholder="namnv@uniconhub.com hoặc daotao@..."
                      className="h-9 text-xs font-mono"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold flex items-center justify-between">
                      <span>Tài khoản đăng nhập SMTP (Username / Gmail)</span>
                      <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
                        (Bắt buộc đuôi @gmail.com)
                      </span>
                    </Label>
                    <Input
                      value={config.smtpUser}
                      onChange={(e) => setConfig({ ...config, smtpUser: e.target.value })}
                      placeholder="VD: your_email@gmail.com"
                      className={`h-9 text-xs font-mono ${
                        config.provider === "GMAIL_SMTP" &&
                        config.smtpUser &&
                        !config.smtpUser.toLowerCase().endsWith("@gmail.com")
                          ? "border-amber-500 bg-amber-500/10 focus-visible:ring-amber-500"
                          : ""
                      }`}
                      required
                    />
                    {config.provider === "GMAIL_SMTP" &&
                      config.smtpUser &&
                      !config.smtpUser.toLowerCase().endsWith("@gmail.com") && (
                        <p className="text-[11px] font-medium text-amber-600 dark:text-amber-400 leading-tight">
                          ⚠️ Bạn đang điền <strong>{config.smtpUser}</strong>. Máy chủ Gmail yêu cầu địa chỉ có đuôi{" "}
                          <strong>@gmail.com</strong> của tài khoản Google đã tạo mã mật khẩu ứng dụng.
                        </p>
                      )}
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs font-semibold flex items-center justify-between">
                      <span>Mật khẩu ứng dụng (App Password 16 chữ số)</span>
                      <span className="text-[10px] text-muted-foreground font-normal">
                        (Mã 16 ký tự Google: vcuc zwoo qlya mtcr)
                      </span>
                    </Label>
                    <Input
                      type="text"
                      value={config.smtpPassword}
                      onChange={(e) => setConfig({ ...config, smtpPassword: e.target.value })}
                      placeholder="vcuc zwoo qlya mtcr"
                      className="h-9 text-xs font-mono"
                      required
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-primary/25 bg-primary/5 p-3.5 text-xs text-foreground space-y-1.5">
                  <div className="font-bold text-primary flex items-center gap-1.5">
                    <Info className="size-4" /> Lưu ý quan trọng để gửi email thật thành công qua Google Gmail:
                  </div>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    • <strong>Tài khoản đăng nhập SMTP:</strong> Phải là địa chỉ <strong><code>...@gmail.com</code></strong> của tài khoản Google đã sinh ra Mật khẩu ứng dụng <strong><code>vcuc zwoo qlya mtcr</code></strong>.<br />
                    • <strong>From Email:</strong> Vẫn hiển thị là <strong><code>namnv@uniconhub.com</code></strong> hoặc tên Trung tâm Đào tạo một cách trang trọng.<br />
                    • Ngay sau khi nhập địa chỉ <strong><code>...@gmail.com</code></strong> vào ô <em>Tài khoản đăng nhập SMTP</em> ở trên và bấm <strong>Lưu</strong>, bạn có thể bấm <strong>"Kiểm tra gửi Test"</strong> để nhận email thử nghiệm ngay lập tức!
                  </p>
                </div>

                <div className="flex justify-between items-center pt-2 border-t">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleReset}
                    className="text-xs text-muted-foreground hover:text-foreground gap-1"
                  >
                    <RotateCcw className="size-3.5" /> Khôi phục mặc định
                  </Button>

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setTestModalOpen(true)}
                      className="text-xs gap-1.5"
                    >
                      <Send className="size-3.5 text-primary" /> Kiểm tra gửi Test
                    </Button>
                    <Button type="submit" size="sm" className="text-xs gap-1.5 bg-primary font-semibold">
                      <Save className="size-3.5" /> Lưu cấu hình Email
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </form>
        </TabsContent>

        {/* TAB 2: MẪU EMAIL & LIVE PREVIEW */}
        <TabsContent value="templates" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Sparkles className="size-4 text-primary" /> Thiết kế Mẫu Email Gửi Học viên
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Soạn thảo văn bản thuần (không cần code HTML) gửi tự động khi có đăng ký mới hoặc thanh toán thành công.
                  </CardDescription>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex gap-1.5 border rounded-lg p-1 bg-muted/50">
                    <Button
                      type="button"
                      size="sm"
                      variant={templateType === "REG" ? "default" : "ghost"}
                      onClick={() => setTemplateType("REG")}
                      className="text-xs h-7 gap-1"
                    >
                      1. Xác nhận nộp hồ sơ & Chuyển khoản
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={templateType === "PAY" ? "default" : "ghost"}
                      onClick={() => setTemplateType("PAY")}
                      className="text-xs h-7 gap-1"
                    >
                      2. Biên nhận thanh toán thành công
                    </Button>
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Tiêu đề thư */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Tiêu đề thư (Email Subject)</Label>
                <Input
                  value={templateType === "REG" ? config.regSubject : config.paySubject}
                  onChange={(e) => {
                    if (templateType === "REG") setConfig({ ...config, regSubject: e.target.value });
                    else setConfig({ ...config, paySubject: e.target.value });
                  }}
                  className="h-9 text-xs font-semibold"
                  placeholder="Nhập tiêu đề email..."
                />
              </div>

              {/* Danh sách biến placeholder */}
              <div className="space-y-1 p-2.5 rounded-lg border bg-muted/30">
                <span className="text-[11px] font-semibold text-muted-foreground block">
                  💡 Thẻ biến dữ liệu tự động điền (Bấm vào để sao chép nhanh):
                </span>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[
                    "student_name",
                    "student_email",
                    "student_phone",
                    "application_code",
                    "class_name",
                    "class_code",
                    "tuition_fee",
                    "bank_name",
                    "bank_account",
                    "account_name",
                    "payment_content",
                    "lookup_url",
                    "created_at",
                  ].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(`{{${v}}}`);
                        toast.success(`Đã sao chép: {{${v}}}`);
                      }}
                      className="inline-flex items-center gap-1 rounded bg-background px-2 py-0.5 font-mono text-[10.5px] hover:bg-primary/10 hover:text-primary transition-colors cursor-pointer border shadow-xs"
                      title="Bấm để sao chép"
                    >
                      <Copy className="size-2.5 text-muted-foreground" />
                      {`{{${v}}}`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mode Toggle & Editor */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 bg-muted p-1 rounded-lg border text-xs">
                    <button
                      type="button"
                      onClick={() => setEditorMode("TEXT")}
                      className={`px-3 py-1 font-semibold rounded-md transition-colors text-xs ${
                        editorMode === "TEXT"
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      📝 Soạn thảo Văn bản Text (Dễ dùng nhất)
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorMode("HTML")}
                      className={`px-3 py-1 font-semibold rounded-md transition-colors text-xs ${
                        editorMode === "HTML"
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      ⚙️ Soạn thảo Code HTML (Nâng cao)
                    </button>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleResetTemplateToDefault}
                    className="text-xs h-7 text-muted-foreground hover:text-foreground gap-1"
                  >
                    <RotateCcw className="size-3" /> Nạp lại nội dung mẫu chuẩn BV
                  </Button>
                </div>

                {/* Grid 2 cột: Text Editor & Live Preview */}
                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold">
                        {editorMode === "TEXT" ? "Nội dung thư (Dạng Text tiếng Việt thông thường)" : "Nội dung Code HTML"}
                      </Label>
                      {editorMode === "TEXT" && (
                        <span className="text-[10.5px] text-muted-foreground">
                          Tự động định dạng thành email HTML chuẩn
                        </span>
                      )}
                    </div>

                    {editorMode === "TEXT" ? (
                      <Textarea
                        value={currentText}
                        onChange={(e) => handleTextChange(e.target.value)}
                        rows={16}
                        className="font-sans text-xs leading-relaxed resize-y"
                        placeholder="Nhập nội dung thư bằng tiếng Việt thông thường..."
                      />
                    ) : (
                      <Textarea
                        value={currentHtml}
                        onChange={(e) => {
                          if (templateType === "REG") setConfig({ ...config, regBodyHtml: e.target.value });
                          else setConfig({ ...config, payBodyHtml: e.target.value });
                        }}
                        rows={16}
                        className="font-mono text-xs leading-relaxed resize-y"
                      />
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Eye className="size-3.5 text-primary" /> Xem trước Email thực tế gửi cho học viên
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        Mô phỏng thực tế
                      </Badge>
                    </Label>
                    <div
                      className="rounded-xl border border-border bg-slate-100 dark:bg-slate-900/40 p-3 max-h-[380px] overflow-y-auto shadow-inner"
                      dangerouslySetInnerHTML={{ __html: renderedPreviewHtml }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <Button
                  type="button"
                  onClick={() => {
                    saveEmailConfig(config);
                    toast.success("✅ Đã lưu cấu hình mẫu email thành công!");
                  }}
                  size="sm"
                  className="text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-sm"
                >
                  <Save className="size-3.5" /> Lưu mẫu Email này
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: LỊCH SỬ GỬI EMAIL (OUTBOX LOGS) */}
        <TabsContent value="logs" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-base">Nhật ký Gửi Email cho Học viên</CardTitle>
                  <CardDescription className="text-xs">
                    Theo dõi toàn bộ các email tự động đã gửi từ hệ thống cho học viên nộp hồ sơ.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="Tìm theo email, tên, mã hồ sơ..."
                    value={searchLog}
                    onChange={(e) => setSearchLog(e.target.value)}
                    className="h-8 text-xs sm:w-60"
                  />
                  {logs.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (window.confirm("Bạn có chắc chắn muốn xóa toàn bộ lịch sử gửi email?")) {
                          clearEmailLogs();
                          setLogs([]);
                          toast.success("Đã xóa nhật ký gửi email");
                        }
                      }}
                      className="h-8 text-xs text-muted-foreground hover:text-destructive gap-1"
                    >
                      <Trash2 className="size-3.5" /> Xóa lịch sử
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>

            <CardContent>
              {filteredLogs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
                  <Mail className="size-10 text-muted-foreground/40 mb-2" />
                  <p className="text-sm font-medium">Chưa có email nào trong nhật ký</p>
                  <p className="text-xs">Khi học viên đăng ký trực tuyến, email xác nhận sẽ được ghi nhận tại đây.</p>
                </div>
              ) : (
                <div className="divide-y rounded-lg border">
                  {filteredLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 text-xs transition-colors hover:bg-muted/40"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-foreground">{log.toName}</span>
                          <span className="font-mono text-muted-foreground">&lt;{log.toEmail}&gt;</span>
                          {log.applicationCode && (
                            <Badge variant="outline" className="font-mono text-[10px] bg-primary/5 text-primary border-primary/20">
                              {log.applicationCode}
                            </Badge>
                          )}
                          <Badge
                            variant={
                              log.status === "SUCCESS"
                                ? "default"
                                : log.status === "FAILED"
                                  ? "destructive"
                                  : "secondary"
                            }
                            className="text-[10px] h-5 gap-1"
                          >
                            {log.status === "SUCCESS" ? (
                              <CheckCircle2 className="size-3" />
                            ) : (
                              <XCircle className="size-3" />
                            )}
                            {log.status === "SUCCESS" ? "Thành công" : "Thất bại"}
                          </Badge>
                        </div>
                        <p className="font-medium text-foreground line-clamp-1">{log.subject}</p>
                        <span className="text-[11px] text-muted-foreground">
                          Thời gian gửi: {new Date(log.sentAt).toLocaleString("vi-VN")}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPreviewLog(log)}
                          className="h-7 text-xs gap-1"
                        >
                          <Eye className="size-3" /> Xem thư
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleResendLog(log)}
                          className="h-7 text-xs gap-1 text-primary hover:bg-primary/10"
                        >
                          <Send className="size-3" /> Gửi lại
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Modal Kiểm tra Gửi Email Thử nghiệm */}
      <Dialog open={testModalOpen} onOpenChange={setTestModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-primary/10 p-2 text-primary">
                <Send className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold">Gửi Email Thử Nghiệm</DialogTitle>
                <DialogDescription className="text-xs">
                  Kiểm tra kết nối và khả năng gửi thư từ máy chủ SMTP Gmail đến hòm thư thực tế.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Địa chỉ Email người nhận test *</Label>
              <Input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="VD: email_cua_ban@gmail.com"
                className="h-9 text-xs font-mono"
                required
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              Hệ thống sẽ gửi một bức thư kiểm tra kết nối từ <strong>{config.fromEmail}</strong>.
            </p>
          </div>

          <DialogFooter className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setTestModalOpen(false)}>
              Hủy
            </Button>
            <Button
              size="sm"
              onClick={handleSendTest}
              disabled={testing}
              className="gap-1.5 bg-primary text-primary-foreground font-semibold"
            >
              {testing ? "Đang gửi..." : "Gửi ngay"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Xem chi tiết Email đã gửi */}
      <Dialog open={!!previewLog} onOpenChange={(open) => !open && setPreviewLog(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">{previewLog?.subject}</DialogTitle>
            <DialogDescription className="text-xs">
              Gửi tới: <strong>{previewLog?.toName}</strong> &lt;{previewLog?.toEmail}&gt; · Thời gian:{" "}
              {previewLog && new Date(previewLog.sentAt).toLocaleString("vi-VN")}
            </DialogDescription>
          </DialogHeader>

          {previewLog && (
            <div
              className="rounded-xl border border-border bg-slate-50 p-4 max-h-[500px] overflow-y-auto shadow-inner"
              dangerouslySetInnerHTML={{ __html: previewLog.bodyHtml }}
            />
          )}

          <DialogFooter className="flex justify-between items-center">
            <Badge
              variant={previewLog?.status === "SUCCESS" ? "default" : "destructive"}
              className="text-xs"
            >
              Trạng thái: {previewLog?.status === "SUCCESS" ? "Đã gửi thành công" : "Gửi thất bại"}
            </Badge>
            <Button size="sm" onClick={() => setPreviewLog(null)}>
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
