const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendResetPasswordEmail = async (to, resetLink) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM || `"Honey Group" <${process.env.EMAIL_USER}>`,
    to,
    subject: 'Réinitialisation de votre mot de passe - Honey Group',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1e293b;">Honey Group</h2>
        <p>Bonjour,</p>
        <p>Vous avez demandé la réinitialisation de votre mot de passe.</p>
        <p>Cliquez sur le bouton ci-dessous pour définir un nouveau mot de passe :</p>
        <a href="${resetLink}" 
           style="display: inline-block; background-color: #2563eb; color: white; 
                  padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 16px 0;">
          Réinitialiser mon mot de passe
        </a>
        <p style="color: #64748b; font-size: 14px;">
          Ce lien est valable pendant 1 heure.<br>
          Si vous n'avez pas fait cette demande, ignorez cet email.
        </p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};

const sendReservationStatusEmail = async ({
  clientEmail,
  clientNom,
  hotelNom,
  ville,
  dateDebut,
  dateFin,
  nombrePersonnes,
  statut,
  motifRefus,
  facture,
}) => {
  if (!clientEmail) return;

  const estAcceptee = statut === 'confirmee' || statut === 'acceptee';
  const numFacture = facture?.numeroFacture || 'PROFORMA';

  const sujet = estAcceptee
    ? `✅ Confirmation & Facture N° ${numFacture} — ${hotelNom} (Honey Group)`
    : `❌ Mise à jour concernant votre demande de séjour — ${hotelNom} (Honey Group)`;

  const blocFactureHTML = estAcceptee && facture ? `
    <div style="margin-top: 20px; border: 1px solid #d1d5db; border-radius: 6px; overflow: hidden;">
      <div style="background-color: #1e3a8a; color: white; padding: 10px 15px; font-weight: bold;">
        FACTURE DÉFINITIVE N° ${facture.numeroFacture}
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <tr style="background-color: #f3f4f6;">
          <th style="text-align: left; padding: 10px; border-bottom: 1px solid #e5e7eb;">Désignation</th>
          <th style="text-align: right; padding: 10px; border-bottom: 1px solid #e5e7eb;">Montant</th>
        </tr>
        <tr>
          <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">
            Séjour (${facture.nbNuits} nuit${facture.nbNuits > 1 ? 's' : ''} × ${Number(facture.tarifUnitaire).toLocaleString('fr-FR')} ${facture.devise})
          </td>
          <td style="text-align: right; padding: 10px; border-bottom: 1px solid #e5e7eb;">
            ${Number(facture.sousTotal).toLocaleString('fr-FR')} ${facture.devise}
          </td>
        </tr>
        ${
          facture.remisePourcent > 0
            ? `<tr style="color: #059669; background-color: #ecfdf5;">
                <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">
                  <strong>Promotion appliquée :</strong> ${facture.titrePromo} (-${facture.remisePourcent}%)
                </td>
                <td style="text-align: right; padding: 10px; border-bottom: 1px solid #e5e7eb;">
                  -${Number(facture.montantRemise).toLocaleString('fr-FR')} ${facture.devise}
                </td>
              </tr>`
            : ''
        }
        <tr style="background-color: #f9fafb; font-size: 16px;">
          <td style="padding: 12px;"><strong>TOTAL NET À PAYER</strong></td>
          <td style="text-align: right; padding: 12px; color: #1e3a8a;">
            <strong>${Number(facture.totalNet).toLocaleString('fr-FR')} ${facture.devise}</strong>
          </td>
        </tr>
      </table>
    </div>
  ` : '';

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 620px; margin: auto; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
      <div style="background-color: ${estAcceptee ? '#059669' : '#dc2626'}; color: white; padding: 20px; text-align: center;">
        <h2 style="margin: 0;">HONEY GROUP MADAGASCAR</h2>
        <p style="margin: 5px 0 0;">${estAcceptee ? 'Confirmation de séjour et Facture' : 'Information sur votre demande'}</p>
      </div>
      <div style="padding: 24px; color: #374151; line-height: 1.6;">
        <p>Bonjour <strong>${clientNom || 'Cher(e) client(e)'}</strong>,</p>
        <p>
          ${
            estAcceptee
              ? `Nous avons le plaisir de vous informer que votre demande de séjour à l'établissement <strong>${hotelNom}</strong>${ville ? ` (${ville})` : ''} a été <strong>acceptée et confirmée</strong> par notre équipe. Vous trouverez votre facture détaillée ci-dessous :`
              : `Nous vous informons que votre demande de séjour à l'établissement <strong>${hotelNom}</strong> n'a malheureusement pas pu être validée.`
          }
        </p>
        <div style="background-color: #f9fafb; padding: 15px; border-radius: 6px; margin: 16px 0; font-size: 14px;">
          <p style="margin: 4px 0;"><strong>Hôtel :</strong> ${hotelNom}</p>
          <p style="margin: 4px 0;"><strong>Période :</strong> du ${new Date(dateDebut).toLocaleDateString('fr-FR')} au ${new Date(dateFin).toLocaleDateString('fr-FR')}</p>
          <p style="margin: 4px 0;"><strong>Voyageurs :</strong> ${nombrePersonnes || 1} personne(s)</p>
          <p style="margin: 4px 0;"><strong>Statut :</strong> ${estAcceptee ? 'Confirmée' : 'Refusée'}</p>
          ${!estAcceptee && motifRefus ? `<p style="margin: 4px 0; color: #b91c1c;"><strong>Motif :</strong> ${motifRefus}</p>` : ''}
        </div>

        ${blocFactureHTML}

        <p style="margin-top: 24px;">Pour toute question complémentaire, notre équipe de forfaitistes reste à votre entière disposition.</p>
        <p style="margin-top: 16px;">Cordialement,<br><strong>L'équipe Tourisme — Honey Group</strong></p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || `"Honey Group" <${process.env.EMAIL_USER}>`,
    to: clientEmail,
    subject: sujet,
    html: htmlContent,
  });
};

module.exports = {
  sendResetPasswordEmail,
  sendReservationStatusEmail,
};
