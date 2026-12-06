import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { PhoneIcon, ShieldIcon, CheckCircleIcon } from './Icons';
import './ContactOwnerSection.css';

function ContactOwnerSection({
  propertyTitle,
  ownerName,
  ownerPhone,
  showDirectPhone = false,
}) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  if (!showDirectPhone || !ownerPhone) {
    return null;
  }

  const normalizedPhone = ownerPhone.replace(/[^0-9+]/g, '');

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(ownerPhone);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard fallback ignored safely
    }
  };

  return (
    <div className="contact-owner-box" id="direct-owner-contact">
      <div className="contact-owner-header">
        <div>
          <span className="direct-verified-pill">
            <ShieldIcon size={13} />
            <span>{t('contact.verifiedOwnerTag')}</span>
          </span>
          <h3>{ownerName || t('common.ownerFallback')}</h3>
          <p>{t('contact.directPhoneLabel')}</p>
        </div>
      </div>

      <div className="contact-phone-display">
        <span className="phone-number-text tabular-nums ltr-isolate">
          {ownerPhone}
        </span>
        <button
          type="button"
          className="copy-phone-btn"
          onClick={handleCopyPhone}
          aria-label={t('contact.copyPhoneAria')}
        >
          {copied ? (
            <>
              <CheckCircleIcon size={14} />
              <span>{t('contact.copied')}</span>
            </>
          ) : (
            <span>{t('contact.copy')}</span>
          )}
        </button>
      </div>

      <a
        id="call-owner-action"
        href={`tel:${normalizedPhone}`}
        className="ee-btn ee-btn-secondary call-owner-btn"
        title={t('contact.callTitle', { title: propertyTitle })}
      >
        <PhoneIcon size={16} />
        <span>{t('contact.callActionBtn')}</span>
      </a>

      <p className="contact-helper-note">
        {t('contact.dialHelperPrefix')}{' '}
        <span className="ltr-isolate">{normalizedPhone}</span>{' '}
        {t('contact.dialHelperSuffix')}
      </p>
    </div>
  );
}

export default ContactOwnerSection;
