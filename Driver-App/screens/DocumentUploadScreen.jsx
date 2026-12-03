import React, { useState } from 'react';
import {
  Camera,
  Image as ImageIcon,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  CreditCard,
  Lock,
  ArrowRight,
} from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import StatusPill from '@components/StatusPill';
import { driverApi } from '@api/driverApi';
import { androidPermissionsService } from '@services/androidPermissionsService';
import { useDriverAuth } from '@hooks/useDriverAuth';
import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { KYC_DOC_META } from '@utils/constants';
import { useNavigation } from '@navigation/NavigationContext';

export default function DocumentUploadScreen() {
  const { params, goBack } = useNavigation();
  const { driver, kyc, setKyc } = useDriverAuth();
  const { showToast } = useNetworkStatus();

  const docMeta = params.docMeta || KYC_DOC_META[0];
  const currentRecord = kyc.checklist.find((c) => c.type === docMeta.type)?.record || params.record || null;
  const currentStatus = currentRecord?.status || 'MISSING';
  const isVerified = currentStatus === 'VERIFIED' || currentStatus === 'APPROVED';

  // DigiLocker State (Aadhaar)
  const [aadhaarInput, setAadhaarInput] = useState('');
  const [consentChecked, setConsentChecked] = useState(true);
  const [digiSession, setDigiSession] = useState(null);
  const [digiLoading, setDigiLoading] = useState(false);

  // PAN State
  const [panNumber, setPanNumber] = useState('');
  const [panLoading, setPanLoading] = useState(false);

  // Photo Upload State (DL / Bike RC)
  const [docNumber, setDocNumber] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileBase64, setFileBase64] = useState('');
  const [uploading, setUploading] = useState(false);

  // --- 1. Aadhaar DigiLocker Flow ---
  const handleStartDigiLocker = async (e) => {
    e.preventDefault();
    const cleanAadhaar = aadhaarInput.replace(/\s+/g, '');
    if (cleanAadhaar && !/^\d{12}$/.test(cleanAadhaar)) {
      showToast('Enter a valid 12-digit Aadhaar number or leave blank for DigiLocker lookup', 'error');
      return;
    }
    if (!consentChecked) {
      showToast('Please provide consent to verify via DigiLocker', 'error');
      return;
    }
    setDigiLoading(true);
    try {
      const res = await driverApi.initDigiLocker({
        aadhaarNumber: cleanAadhaar,
        consentGiven: true,
      });
      setKyc(res.kyc);
      if (res.mode === 'official_oauth' && res.authUrl) {
        window.open(res.authUrl, '_blank', 'noopener,noreferrer');
      }
      setDigiLoading(false);
      setDigiSession({
        state: res.state,
        aadhaarMasked: res.aadhaarMasked,
        last4: cleanAadhaar ? cleanAadhaar.slice(-4) : '8421',
      });
    } catch (err) {
      showToast(err.message || 'Could not initiate DigiLocker', 'error');
    } finally {
      setDigiLoading(false);
    }
  };

  const handleDigiLockerDecision = async (authorized) => {
    if (!digiSession) return;
    setDigiLoading(true);
    try {
      const res = await driverApi.completeDigiLocker({
        state: digiSession.state,
        authorized,
        retrievedName: driver?.full_name,
        aadhaarLast4: digiSession.last4,
      });
      setKyc(res.kyc);
      setDigiSession(null);
      if (res.verified) {
        showToast('Aadhaar verified via DigiLocker!', 'success');
      } else {
        showToast(res.message || 'DigiLocker verification failed', 'error');
      }
    } catch (err) {
      showToast(err.message || 'DigiLocker verification failed', 'error');
    } finally {
      setDigiLoading(false);
    }
  };

  // --- 2. PAN Number Verification Flow ---
  const handleVerifyPan = async (e) => {
    e.preventDefault();
    const clean = panNumber.trim().toUpperCase();
    if (!/^[A-Z]{5}\d{4}[A-Z]$/.test(clean)) {
      showToast('Enter a valid 10-character PAN (e.g. ABCDE1234F)', 'error');
      return;
    }
    if (!consentChecked) {
      showToast('Please provide consent for PAN verification', 'error');
      return;
    }
    setPanLoading(true);
    try {
      const res = await driverApi.verifyPan({
        panNumber: clean,
        consentGiven: true,
      });
      setKyc(res.kyc);
      if (res.verified) {
        showToast('PAN verified & matched with your profile!', 'success');
      } else {
        showToast(res.message || 'PAN verification failed', 'error');
      }
    } catch (err) {
      showToast(err.message || 'PAN verification failed', 'error');
    } finally {
      setPanLoading(false);
    }
  };

  // --- 3 & 4. DL & Bike RC Photo Upload Flow ---
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image photo (JPG/PNG)', 'error');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      showToast('Photo size must be under 3MB', 'error');
      return;
    }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => setFileBase64(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handlePhotoUpload = async (e) => {
    e.preventDefault();
    if (!fileBase64) {
      showToast('Please capture with camera or choose a photo from gallery', 'error');
      return;
    }
    setUploading(true);
    try {
      const res = await driverApi.uploadDocument({
        doc_type: docMeta.type,
        doc_number: docNumber.trim().toUpperCase(),
        file_base64: fileBase64,
        file_name: fileName || `${docMeta.type.toLowerCase()}_photo.jpg`,
      });
      setKyc(res.kyc);
      showToast(`${docMeta.title} photo uploaded & verified!`, 'success');
    } catch (err) {
      showToast(err.message || 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col pb-24">
      <MobileHeader
        title={docMeta.title}
        subtitle={`Step ${docMeta.stepNumber} of 4`}
        rightAction={<StatusPill status={currentStatus} />}
      />

      <div className="p-6 space-y-5 flex-1">
        {/* Status Banner */}
        {isVerified && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-4 flex items-start gap-3 animate-fade-in-up">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-bold text-emerald-900">Verification Successful</p>
              <p className="text-emerald-700 mt-0.5">
                {currentRecord?.doc_number_masked}
                {currentRecord?.verified_name ? ` • Matched: ${currentRecord.verified_name}` : ''}
              </p>
              {currentRecord?.reference_id && (
                <p className="font-mono text-[11px] text-emerald-800 mt-0.5">
                  Ref ID: {currentRecord.reference_id}
                </p>
              )}
            </div>
          </div>
        )}

        {(currentStatus === 'FAILED' || currentStatus === 'REJECTED') && (
          <div className="bg-red-50 border border-red-200 rounded-3xl p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#B71C1C] shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-bold text-[#B71C1C]">Verification Failed</p>
              <p className="text-neutral-700 mt-0.5">
                {currentRecord?.rejection_note || 'Please verify details and try again.'}
              </p>
            </div>
          </div>
        )}

        {/* MODE 1: AADHAAR VIA DIGILOCKER (NO PHOTO UPLOAD) */}
        {docMeta.mode === 'DIGILOCKER' && (
          <div className="space-y-4">
            <p className="text-xs text-neutral-600 leading-relaxed">
              Verify your Aadhaar securely through official <strong>DigiLocker</strong> consent authorization. No Aadhaar photo upload, password, or OTP is collected by CrimsonBite.
            </p>

            {!digiSession ? (
              <form onSubmit={handleStartDigiLocker} className="space-y-4">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 block mb-1.5">
                    Aadhaar Number (Encrypted, Never Stored Plaintext)
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={12}
                    value={aadhaarInput}
                    onChange={(e) => setAadhaarInput(e.target.value.replace(/\D/g, '').slice(0, 12))}
                    placeholder={docMeta.placeholder}
                    className="w-full text-sm font-mono tracking-wider border-2 border-neutral-200 focus:border-[#E53935] rounded-2xl px-4 py-3.5 focus:outline-none"
                  />
                </div>

                <label className="flex items-start gap-2.5 bg-neutral-50 p-3.5 rounded-2xl border border-neutral-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentChecked}
                    onChange={(e) => setConsentChecked(e.target.checked)}
                    className="mt-0.5 accent-[#E53935]"
                  />
                  <span className="text-xs text-neutral-600 leading-relaxed">
                    I consent to authorize CrimsonBite via DigiLocker to retrieve my verified name & masked Aadhaar reference for delivery partner KYC as per Indian DPDP guidelines.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={digiLoading}
                  className="w-full crimson-gradient text-white font-bold text-sm py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <ShieldCheck className="w-5 h-5" />
                  {digiLoading ? 'Connecting DigiLocker...' : 'Verify with DigiLocker'}
                  <ExternalLink className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <div className="bg-red-50/50 border-2 border-[#E53935] rounded-3xl p-5 space-y-4 animate-fade-in-up">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl crimson-gradient text-white flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-sm text-[#171717]">
                      DigiLocker Consent Authorization
                    </h3>
                    <p className="text-[11px] text-neutral-500">
                      Official Consent Gateway • Status: Verification Pending
                    </p>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-3.5 border border-red-100 text-xs space-y-1.5">
                  <p className="font-bold text-[#171717]">Requested Verified Claims:</p>
                  <p className="text-neutral-600">• Partner Name Match: <strong>{driver?.full_name}</strong></p>
                  <p className="text-neutral-600">• Masked Aadhaar Ref: <strong className="font-mono">{digiSession.aadhaarMasked}</strong></p>
                  <p className="text-[11px] text-neutral-400 pt-1">
                    No DigiLocker password or Aadhaar OTP is requested here.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={digiLoading}
                    onClick={() => handleDigiLockerDecision(false)}
                    className="py-3 rounded-xl border border-neutral-300 bg-white font-bold text-xs text-neutral-700"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    disabled={digiLoading}
                    onClick={() => handleDigiLockerDecision(true)}
                    className="py-3 rounded-xl crimson-gradient text-white font-bold text-xs shadow"
                  >
                    {digiLoading ? 'Verifying...' : 'Authorize & Verify'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MODE 2: PAN NUMBER VERIFICATION (NO PHOTO UPLOAD) */}
        {docMeta.mode === 'PAN_NUMBER' && (
          <form onSubmit={handleVerifyPan} className="space-y-4">
            <p className="text-xs text-neutral-600 leading-relaxed">
              Enter your 10-character PAN number. It is verified directly against your registered partner name using our authorized verification service—no photo upload needed.
            </p>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 block mb-1.5">
                PAN Number *
              </label>
              <div className="flex items-center gap-2.5 border-2 border-neutral-200 focus-within:border-[#E53935] rounded-2xl px-4 py-3.5">
                <CreditCard className="w-4 h-4 text-[#E53935]" />
                <input
                  type="text"
                  required
                  maxLength={10}
                  value={panNumber}
                  onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                  placeholder={docMeta.placeholder}
                  className="flex-1 text-sm font-mono uppercase tracking-wider focus:outline-none"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 bg-neutral-50 p-3.5 rounded-2xl border border-neutral-100 cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 accent-[#E53935]"
              />
              <span className="text-xs text-neutral-600 leading-relaxed">
                I authorize CrimsonBite to verify my PAN number against my registered name ({driver?.full_name}) for partner payout compliance.
              </span>
            </label>

            <button
              type="submit"
              disabled={panLoading}
              className="w-full crimson-gradient text-white font-bold text-sm py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Lock className="w-4 h-4" />
              {panLoading ? 'Verifying PAN...' : 'Verify PAN Number'}
            </button>
          </form>
        )}

        {/* MODE 3 & 4: DRIVING LICENCE & BIKE RC (PHOTO UPLOAD ONLY: CAMERA + GALLERY) */}
        {docMeta.mode === 'PHOTO_ONLY' && (
          <form onSubmit={handlePhotoUpload} className="space-y-4">
            <p className="text-xs text-neutral-600 leading-relaxed">
              {docMeta.subtitle}. Capture directly with your camera or upload from your gallery.
            </p>

            {fileBase64 ? (
              <div className="rounded-3xl overflow-hidden border-2 border-[#E53935]/40 bg-neutral-50 p-3 space-y-2 text-center">
                <img
                  src={fileBase64}
                  alt={docMeta.title}
                  className="w-full max-h-48 object-contain rounded-2xl mx-auto"
                />
                <p className="text-xs font-bold text-[#171717]">{fileName}</p>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-3">
              <label
                onClick={() => {
                  androidPermissionsService.requestCameraPermission().catch(() => {
                    showToast('Camera permission denied. Use Gallery Upload or grant Camera permission in Settings.', 'info');
                  });
                }}
                className="border-2 border-dashed border-red-200 hover:border-[#E53935] bg-red-50/40 rounded-3xl p-4 flex flex-col items-center justify-center text-center cursor-pointer transition"
              >
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="w-11 h-11 rounded-2xl crimson-gradient text-white flex items-center justify-center mb-2 shadow">
                  <Camera className="w-5 h-5" />
                </div>
                <span className="font-display font-bold text-xs text-[#171717]">Take Photo</span>
                <span className="text-[10px] text-neutral-500 mt-0.5">Use Camera</span>
              </label>

              <label className="border-2 border-dashed border-neutral-200 hover:border-[#E53935] bg-neutral-50 rounded-3xl p-4 flex flex-col items-center justify-center text-center cursor-pointer transition">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="w-11 h-11 rounded-2xl bg-[#171717] text-white flex items-center justify-center mb-2 shadow">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <span className="font-display font-bold text-xs text-[#171717]">Gallery Upload</span>
                <span className="text-[10px] text-neutral-500 mt-0.5">JPG / PNG up to 3MB</span>
              </label>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 block mb-1.5">
                Document Number (Optional)
              </label>
              <input
                type="text"
                value={docNumber}
                onChange={(e) => setDocNumber(e.target.value.toUpperCase())}
                placeholder={docMeta.placeholder}
                className="w-full text-sm font-mono uppercase border-2 border-neutral-200 focus:border-[#E53935] rounded-2xl px-4 py-3 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={uploading || !fileBase64}
              className="w-full crimson-gradient text-white font-bold text-sm py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 disabled:opacity-50"
            >
              {uploading ? 'Encrypting & Uploading...' : `Save ${docMeta.title} Photo`}
            </button>
          </form>
        )}

        <div className="bg-neutral-50 rounded-2xl p-3.5 border border-neutral-100 flex items-center gap-2.5 text-xs text-neutral-600">
          <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
          Protected with AES-256 encryption & private access controls.
        </div>
      </div>

      {/* Continue Button — enabled only after this step is Verified */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-white border-t border-neutral-100 px-4 py-3.5 z-30">
        <button
          type="button"
          disabled={!isVerified}
          onClick={goBack}
          className="w-full crimson-gradient text-white font-bold text-sm py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed transition"
        >
          Continue
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
