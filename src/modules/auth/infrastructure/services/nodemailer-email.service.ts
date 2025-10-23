import { Injectable, Logger } from "@nestjs/common";
import * as nodemailer from "nodemailer";
import { EmailService } from "../../application/services/email.service";
import {
  EmailVerificationError,
  PasswordResetEmailError,
  EmailServiceError,
  SmtpConnectionError,
} from "../../domain/errors/auth.errors";

@Injectable()
export class NodemailerEmailService implements EmailService {
  private readonly logger = new Logger(NodemailerEmailService.name);
  private transporter: nodemailer.Transporter;

  constructor() {
    this.createTransporter();
  }

  private createTransporter(): void {
    try {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || "587"),
        secure: process.env.SMTP_SECURE === "true",
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    } catch (error) {
      this.logger.error("Erro ao configurar transporter de email:", error);
      throw new SmtpConnectionError("smtp_config", error.message);
    }
  }

  async sendVerificationEmail(to: string, code: string): Promise<void> {
    try {
      const mailOptions = {
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to,
        subject: "Verificação de conta - Arcade Lunar",
        html: this.getVerificationEmailTemplate(to, code),
      };

      const info = await this.transporter.sendMail(mailOptions);
    } catch (error) {
      this.logger.error(
        `Erro ao enviar email de verificação para ${to}:`,
        error
      );
      throw new EmailVerificationError(
        `Falha ao enviar para ${to}: ${error.message}`
      );
    }
  }

  async sendResetPasswordEmail(to: string, code: string): Promise<void> {
    try {
      const mailOptions = {
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to,
        subject: "Recuperação de senha - Arcade Lunar",
        html: this.getResetPasswordEmailTemplate(to, code),
      };

      const info = await this.transporter.sendMail(mailOptions);
    } catch (error) {
      this.logger.error(
        `Erro ao enviar email de recuperação para ${to}:`,
        error
      );
      throw new PasswordResetEmailError(
        `Falha ao enviar para ${to}: ${error.message}`
      );
    }
  }

  private getVerificationEmailTemplate(to: string, code: string): string {
    try {
      return `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Verificação de Conta</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f4f4f4; }
            .container { max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 10px; }
            .header { text-align: center; color: #333; margin-bottom: 30px; }
            .code { background-color: #007bff; color: white; padding: 15px; text-align: center; font-size: 24px; letter-spacing: 3px; border-radius: 5px; margin: 20px 0; }
            .footer { text-align: center; color: #666; font-size: 12px; margin-top: 30px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎮 Arcade Lunar</h1>
              <h2>Verificação de Conta</h2>
            </div>
            <p>Olá,</p>
            <p>Use o código abaixo para verificar sua conta:</p>
            <div class="code">${code}</div>
            <p>Este código expira em 15 minutos.</p>
            <div class="footer">
              <p>Se você não criou uma conta no Arcade Lunar, ignore este email.</p>
            </div>
          </div>
        </body>
        </html>
      `;
    } catch (error) {
      this.logger.error("Erro ao gerar template de verificação:", error);
      throw new EmailServiceError("verification_template", error.message);
    }
  }

  private getResetPasswordEmailTemplate(to: string, code: string): string {
    try {
      return `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Recuperação de Senha</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background-color: #f4f4f4; }
            .container { max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 10px; }
            .header { text-align: center; color: #333; margin-bottom: 30px; }
            .code { background-color: #dc3545; color: white; padding: 15px; text-align: center; font-size: 24px; letter-spacing: 3px; border-radius: 5px; margin: 20px 0; }
            .footer { text-align: center; color: #666; font-size: 12px; margin-top: 30px; }
            .warning { background-color: #fff3cd; padding: 10px; border-left: 4px solid #ffc107; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎮 Arcade Lunar</h1>
              <h2>Recuperação de Senha</h2>
            </div>
            <p>Olá,</p>
            <p>Você solicitou a recuperação de sua senha. Use o código abaixo:</p>
            <div class="code">${code}</div>
            <div class="warning">
              <strong>⚠️ Importante:</strong> Este código expira em 15 minutos e só pode ser usado uma vez.
            </div>
            <div class="footer">
              <p>Se você não solicitou a recuperação de senha, ignore este email e sua senha permanecerá inalterada.</p>
            </div>
          </div>
        </body>
        </html>
      `;
    } catch (error) {
      this.logger.error("Erro ao gerar template de recuperação:", error);
      throw new EmailServiceError("reset_password_template", error.message);
    }
  }
}
