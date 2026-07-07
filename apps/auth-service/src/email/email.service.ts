import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Transporter } from 'nodemailer';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: Transporter;

  constructor(private readonly configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('email.host'),
      port: this.configService.get<number>('email.port'),
      secure: this.configService.get<boolean>('email.secure'),
      auth: {
        user: this.configService.get<string>('email.user'),
        pass: this.configService.get<string>('email.password'),
      },
    });
  }

  async sendVerificationEmail(
    email: string,
    token: string,
    nickname: string,
  ): Promise<void> {
    const frontendUrl = this.configService.get<string>('email.frontendUrl');
    const verificationUrl = `${frontendUrl}/verify-email?token=${token}`;

    try {
      await this.transporter.sendMail({
        from: this.configService.get<string>('email.from'),
        to: email,
        subject: 'Verify your email address - Lovaville',
        html: this.getVerificationEmailTemplate(nickname, verificationUrl),
      });

      this.logger.log(`Verification email sent to ${email}`);
    } catch (error) {
      this.logger.error(`Failed to send verification email to ${email}`, error);
      throw error;
    }
  }

  async sendPasswordResetEmail(
    email: string,
    token: string,
    nickname: string,
  ): Promise<void> {
    const frontendUrl = this.configService.get<string>('email.frontendUrl');
    const resetUrl = `${frontendUrl}/reset-password?token=${token}`;

    try {
      await this.transporter.sendMail({
        from: this.configService.get<string>('email.from'),
        to: email,
        subject: 'Réinitialisation de votre mot de passe - Lovaville',
        html: this.getPasswordResetEmailTemplate(nickname, resetUrl),
      });

      this.logger.log(`Password reset email sent to ${email}`);
    } catch (error) {
      this.logger.error(`Failed to send password reset email to ${email}`, error);
      throw error;
    }
  }

  private getVerificationEmailTemplate(
    nickname: string,
    verificationUrl: string,
  ): string {
    return `
      <!DOCTYPE html>
      <html lang="fr">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
              line-height: 1.6;
              color: #1a1a1a;
              background-color: #f5f5f5;
              padding: 20px;
            }
            .email-wrapper {
              max-width: 560px;
              margin: 0 auto;
              background-color: #ffffff;
              border-radius: 12px;
              overflow: hidden;
              box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
            }
            .header {
              padding: 48px 40px 32px;
              text-align: center;
              border-bottom: 1px solid #f0f0f0;
            }
            .logo {
              font-size: 28px;
              font-weight: 700;
              color: #8B5CF6;
              letter-spacing: -0.5px;
              margin-bottom: 8px;
            }
            .tagline {
              font-size: 14px;
              color: #6b7280;
              font-weight: 400;
            }
            .content {
              padding: 40px;
            }
            .greeting {
              font-size: 18px;
              font-weight: 600;
              color: #1a1a1a;
              margin-bottom: 16px;
            }
            .message {
              font-size: 15px;
              color: #4b5563;
              margin-bottom: 32px;
              line-height: 1.7;
            }
            .cta-container {
              text-align: center;
              color: #ffffff;
              margin: 32px 0;
            }
            .button {
              display: inline-block;
              background: linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%);
              color: #ffffff;
              padding: 14px 32px;
              text-decoration: none;
              border-radius: 8px;
              font-weight: 600;
              font-size: 15px;
              transition: all 0.3s ease;
              box-shadow: 0 4px 12px rgba(139, 92, 246, 0.25);
            }
            .button:hover {
              transform: translateY(-1px);
              box-shadow: 0 6px 16px rgba(139, 92, 246, 0.35);
            }
            .divider {
              text-align: center;
              margin: 24px 0;
              color: #9ca3af;
              font-size: 13px;
              position: relative;
            }
            .divider::before,
            .divider::after {
              content: '';
              position: absolute;
              top: 50%;
              width: 40%;
              height: 1px;
              background: #e5e7eb;
            }
            .divider::before { left: 0; }
            .divider::after { right: 0; }
            .link-container {
              background: #f9fafb;
              padding: 16px;
              border-radius: 8px;
              margin: 24px 0;
            }
            .link-text {
              font-size: 13px;
              color: #6b7280;
              margin-bottom: 8px;
            }
            .url-link {
              word-break: break-all;
              color: #8B5CF6;
              font-size: 13px;
              text-decoration: none;
            }
            .expiry-notice {
              background: #fef3c7;
              border-left: 3px solid #f59e0b;
              padding: 12px 16px;
              border-radius: 6px;
              margin: 24px 0;
            }
            .expiry-notice p {
              font-size: 14px;
              color: #92400e;
              margin: 0;
            }
            .disclaimer {
              font-size: 13px;
              color: #9ca3af;
              margin-top: 24px;
              line-height: 1.6;
            }
            .footer {
              padding: 32px 40px;
              text-align: center;
              background: #fafafa;
              border-top: 1px solid #f0f0f0;
            }
            .footer-text {
              font-size: 13px;
              color: #9ca3af;
              line-height: 1.8;
            }
            .footer-link {
              color: #8B5CF6;
              text-decoration: none;
            }
            @media only screen and (max-width: 600px) {
              .email-wrapper { border-radius: 0; }
              .header { padding: 32px 24px 24px; }
              .content { padding: 24px; }
              .footer { padding: 24px; }
              .logo { font-size: 24px; }
            }
          </style>
        </head>
        <body>
          <div class="email-wrapper">
            <div class="header">
              <div class="logo">Lovaville</div>
              <div class="tagline">Connect with people who matter</div>
            </div>

            <div class="content">
              <p class="greeting">Bonjour ${nickname},</p>

              <p class="message">
                Merci de vous être inscrit sur Lovaville. Pour commencer à vous connecter avec vos amis et découvrir de nouvelles personnes, veuillez vérifier votre adresse e-mail.
              </p>

              <div class="cta-container">
                <a href="${verificationUrl}" class="button">Vérifier mon adresse e-mail</a>
              </div>

              <div class="divider">ou</div>

              <div class="link-container">
                <p class="link-text">Copiez et collez ce lien dans votre navigateur :</p>
                <a href="${verificationUrl}" class="url-link">${verificationUrl}</a>
              </div>

              <div class="expiry-notice">
                <p><strong>⏱️ Ce lien expire dans 15 minutes</strong></p>
              </div>

              <p class="disclaimer">
                Si vous n'avez pas créé de compte sur Lovaville, vous pouvez ignorer cet e-mail en toute sécurité.
              </p>
            </div>

            <div class="footer">
              <p class="footer-text">
                &copy; ${new Date().getFullYear()} Lovaville. Tous droits réservés.<br>
                <a href="#" class="footer-link">Centre d'aide</a> ·
                <a href="#" class="footer-link">Politique de confidentialité</a> ·
                <a href="#" class="footer-link">Conditions d'utilisation</a>
              </p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  private getPasswordResetEmailTemplate(
    nickname: string,
    resetUrl: string,
  ): string {
    return `
      <!DOCTYPE html>
      <html lang="fr">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
              line-height: 1.6;
              color: #1a1a1a;
              background-color: #f5f5f5;
              padding: 20px;
            }
            .email-wrapper {
              max-width: 560px;
              margin: 0 auto;
              background-color: #ffffff;
              border-radius: 12px;
              overflow: hidden;
              box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
            }
            .header {
              padding: 48px 40px 32px;
              text-align: center;
              border-bottom: 1px solid #f0f0f0;
            }
            .logo {
              font-size: 28px;
              font-weight: 700;
              color: #8B5CF6;
              letter-spacing: -0.5px;
              margin-bottom: 8px;
            }
            .tagline {
              font-size: 14px;
              color: #6b7280;
              font-weight: 400;
            }
            .content {
              padding: 40px;
            }
            .greeting {
              font-size: 18px;
              font-weight: 600;
              color: #1a1a1a;
              margin-bottom: 16px;
            }
            .message {
              font-size: 15px;
              color: #4b5563;
              margin-bottom: 24px;
              line-height: 1.7;
            }
            .security-notice {
              background: #fef3c7;
              border-left: 3px solid #f59e0b;
              padding: 16px;
              border-radius: 6px;
              margin: 24px 0;
            }
            .security-notice p {
              font-size: 14px;
              color: #92400e;
              margin: 0;
            }
            .cta-container {
              text-align: center;
              color: #ffffff;
              margin: 32px 0;
            }
            .button {
              display: inline-block;
              background: linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%);
              color: #ffffff;
              padding: 14px 32px;
              text-decoration: none;
              border-radius: 8px;
              font-weight: 600;
              font-size: 15px;
              transition: all 0.3s ease;
              box-shadow: 0 4px 12px rgba(139, 92, 246, 0.25);
            }
            .button:hover {
              transform: translateY(-1px);
              box-shadow: 0 6px 16px rgba(139, 92, 246, 0.35);
            }
            .divider {
              text-align: center;
              margin: 24px 0;
              color: #9ca3af;
              font-size: 13px;
              position: relative;
            }
            .divider::before,
            .divider::after {
              content: '';
              position: absolute;
              top: 50%;
              width: 40%;
              height: 1px;
              background: #e5e7eb;
            }
            .divider::before { left: 0; }
            .divider::after { right: 0; }
            .link-container {
              background: #f9fafb;
              padding: 16px;
              border-radius: 8px;
              margin: 24px 0;
            }
            .link-text {
              font-size: 13px;
              color: #6b7280;
              margin-bottom: 8px;
            }
            .url-link {
              word-break: break-all;
              color: #8B5CF6;
              font-size: 13px;
              text-decoration: none;
            }
            .expiry-notice {
              background: #fee2e2;
              border-left: 3px solid #ef4444;
              padding: 12px 16px;
              border-radius: 6px;
              margin: 24px 0;
            }
            .expiry-notice p {
              font-size: 14px;
              color: #991b1b;
              margin: 0;
            }
            .disclaimer {
              font-size: 13px;
              color: #9ca3af;
              margin-top: 24px;
              line-height: 1.6;
            }
            .footer {
              padding: 32px 40px;
              text-align: center;
              background: #fafafa;
              border-top: 1px solid #f0f0f0;
            }
            .footer-text {
              font-size: 13px;
              color: #9ca3af;
              line-height: 1.8;
            }
            .footer-link {
              color: #8B5CF6;
              text-decoration: none;
            }
            @media only screen and (max-width: 600px) {
              .email-wrapper { border-radius: 0; }
              .header { padding: 32px 24px 24px; }
              .content { padding: 24px; }
              .footer { padding: 24px; }
              .logo { font-size: 24px; }
            }
          </style>
        </head>
        <body>
          <div class="email-wrapper">
            <div class="header">
              <div class="logo">Lovaville</div>
              <div class="tagline">Connect with people who matter</div>
            </div>

            <div class="content">
              <p class="greeting">Bonjour ${nickname},</p>

              <p class="message">
                Nous avons reçu une demande de réinitialisation de mot de passe pour votre compte Lovaville.
                Si vous êtes à l'origine de cette demande, cliquez sur le bouton ci-dessous pour créer un nouveau mot de passe.
              </p>

              <div class="security-notice">
                <p><strong>🔒 Important :</strong> Si vous n'avez pas demandé de réinitialisation, veuillez ignorer cet e-mail. Votre mot de passe actuel restera inchangé.</p>
              </div>

              <div class="cta-container">
                <a href="${resetUrl}" class="button">Réinitialiser mon mot de passe</a>
              </div>

              <div class="divider">ou</div>

              <div class="link-container">
                <p class="link-text">Copiez et collez ce lien dans votre navigateur :</p>
                <a href="${resetUrl}" class="url-link">${resetUrl}</a>
              </div>

              <div class="expiry-notice">
                <p><strong>⏱️ Ce lien expire dans 1 heure</strong></p>
              </div>

              <p class="disclaimer">
                Pour votre sécurité, ce lien ne peut être utilisé qu'une seule fois.
                Si vous rencontrez des difficultés, vous pouvez demander un nouveau lien de réinitialisation.
              </p>
            </div>

            <div class="footer">
              <p class="footer-text">
                &copy; ${new Date().getFullYear()} Lovaville. Tous droits réservés.<br>
                <a href="#" class="footer-link">Centre d'aide</a> ·
                <a href="#" class="footer-link">Politique de confidentialité</a> ·
                <a href="#" class="footer-link">Conditions d'utilisation</a>
              </p>
            </div>
          </div>
        </body>
      </html>
    `;
  }
}
