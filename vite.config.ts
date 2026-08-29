// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const DEFAULT_CLOUD_PROJECT_ID = "icdpeqvwfthxmvoacvxz";
const DEFAULT_CLOUD_PUBLISHABLE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImljZHBlcXZ3ZnRoeG12b2Fjdnh6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQyODEwODksImV4cCI6MjA5OTg1NzA4OX0.Chvm-iZB8_9hw0PT5dEDcP0fhA_zSmNkIVxUdbgyCCo";

function envValue(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

function setDefaultPublicEnv(name: string, value: string): void {
  if (!envValue(name)) process.env[name] = value;
}

// The browser client needs VITE_* values at build time. Lovable Cloud also
// provides the non-VITE server names in some environments, so mirror them into
// the public build env and keep safe project defaults as a final fallback.
setDefaultPublicEnv(
  "VITE_SUPABASE_PROJECT_ID",
  envValue("SUPABASE_PROJECT_ID") ?? DEFAULT_CLOUD_PROJECT_ID,
);
setDefaultPublicEnv(
  "VITE_SUPABASE_URL",
  envValue("SUPABASE_URL") ??
    `https://${envValue("VITE_SUPABASE_PROJECT_ID") ?? DEFAULT_CLOUD_PROJECT_ID}.supabase.co`,
);
setDefaultPublicEnv(
  "VITE_SUPABASE_PUBLISHABLE_KEY",
  envValue("SUPABASE_PUBLISHABLE_KEY") ?? DEFAULT_CLOUD_PUBLISHABLE_KEY,
);

import nodemailer from "nodemailer";

function emailServerPlugin() {
  return {
    name: "vite-plugin-email-server",
    configureServer(server: any) {
      server.middlewares.use(async (req: any, res: any, next: any) => {
        const url = req.originalUrl || req.url;
        if (url === "/api/send-email" && req.method === "POST") {
          let bodyStr = "";
          req.on("data", (chunk: any) => {
            bodyStr += chunk;
          });
          req.on("end", async () => {
            let smtpUser = "";
            let smtpHost = "smtp.gmail.com";
            let smtpPort = 587;

            try {
              const body = JSON.parse(bodyStr || "{}");
              const { config, to, toName, subject, html, text } = body;

              smtpUser = config?.smtpUser || process.env.SMTP_USER || "daotao.bvdktwct@gmail.com";
              const smtpPass = config?.smtpPassword || process.env.SMTP_PASSWORD || "";
              smtpHost = (config?.smtpHost || process.env.SMTP_HOST || "smtp.gmail.com").trim();
              if (smtpHost.includes("@")) {
                smtpHost = smtpHost.includes("uniconhub.com") || smtpHost.includes("unicomhub.com")
                  ? "mail.privateemail.com"
                  : "smtp.gmail.com";
              }
              smtpPort = Number(config?.smtpPort) || (smtpHost === "mail.privateemail.com" ? 465 : 587);
              const fromName = config?.fromName || "Trung tâm Đào tạo - BVĐK Trung ương Cần Thơ";
              const fromEmail = config?.fromEmail || smtpUser;

              // Check if dummy/placeholder password
              if (!smtpPass || smtpPass.includes("••••") || smtpPass.length < 8) {
                res.setHeader("Content-Type", "application/json");
                res.statusCode = 200;
                res.end(
                  JSON.stringify({
                    success: false,
                    isPlaceholderAuth: true,
                    error:
                      "Mật khẩu ứng dụng Gmail (App Password) chưa được cấu hình. Vui lòng vào Quản trị > Cấu hình Email để nhập mã 16 ký tự của Google.",
                  }),
                );
                return;
              }

              const transporter = nodemailer.createTransport({
                host: smtpHost,
                port: smtpPort,
                secure: smtpPort === 465,
                auth: {
                  user: smtpUser,
                  pass: smtpPass.replace(/\s/g, ""),
                },
                tls: {
                  rejectUnauthorized: false,
                },
              });

              const info = await transporter.sendMail({
                from: `"${fromName}" <${fromEmail}>`,
                to: toName ? `"${toName}" <${to}>` : to,
                subject,
                text: text || "Thông tin từ Hệ thống Đào tạo & CĐT BVĐK Trung ương Cần Thơ",
                html,
              });

              console.log("[EMAIL SERVER] Sent email successfully to:", to, "ID:", info.messageId);
              res.setHeader("Content-Type", "application/json");
              res.statusCode = 200;
              res.end(JSON.stringify({ success: true, messageId: info.messageId }));
            } catch (err: any) {
              console.error("[EMAIL SERVER] Error sending email:", {
                code: err.code,
                responseCode: err.responseCode,
                response: err.response,
                message: err.message,
              });

              let userFriendlyMsg = err.message || "Không thể kết nối máy chủ gửi email.";
              if (err.responseCode === 535 || (err.message && err.message.includes("535"))) {
                userFriendlyMsg = `Lỗi xác thực Google SMTP (Mã 535-5.7.8 BadCredentials): Tài khoản Gmail '${smtpUser}' và Mật khẩu ứng dụng chưa khớp nhau. Vui lòng tạo Mật khẩu ứng dụng mới từ chính tài khoản Gmail này.`;
              } else if (err.code === "ETIMEDOUT" || err.code === "ESOCKET") {
                userFriendlyMsg = `Lỗi kết nối mạng (${err.code}): Không thể kết nối tới máy chủ ${smtpHost}:${smtpPort}.`;
              } else if (err.code === "EAI_FAIL" || err.code === "ENOTFOUND") {
                userFriendlyMsg = `Lỗi tên máy chủ (${err.code}): Máy chủ '${smtpHost}' không tồn tại hoặc sai định dạng.`;
              }

              res.setHeader("Content-Type", "application/json");
              res.statusCode = 200;
              res.end(
                JSON.stringify({
                  success: false,
                  errorCode: err.code || err.responseCode || "SMTP_ERROR",
                  rawResponse: err.response,
                  error: userFriendlyMsg,
                }),
              );
            }
          });
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [emailServerPlugin()],
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
