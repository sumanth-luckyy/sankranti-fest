import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CheckCircle2, XCircle, Search, StopCircle, Upload, AlertTriangle } from 'lucide-react';
import { updateRegistrationStatus, verifyRegistrationById } from '../../lib/firestoreService';

export default function AdminQRScanner() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);

  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualId, setManualId] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState(null); // { state: 'valid' | 'checked_in' | 'invalid' | 'cancelled', record?, rawId }

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const verifyCode = async (rawCode) => {
    const cleaned = String(rawCode || '').trim().toUpperCase();
    if (!cleaned) return;
    setVerifying(true);
    try {
      const record = await verifyRegistrationById(cleaned);
      if (!record) {
        setResult({ state: 'invalid', rawId: cleaned });
      } else if (record.status === 'cancelled') {
        setResult({ state: 'cancelled', record, rawId: cleaned });
      } else if (record.status === 'checked_in') {
        setResult({ state: 'checked_in', record, rawId: cleaned });
      } else {
        setResult({ state: 'valid', record, rawId: cleaned });
      }
    } catch (err) {
      setResult({ state: 'invalid', rawId: cleaned, error: err?.message });
    } finally {
      setVerifying(false);
    }
  };

  const scanFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert',
      });
      if (code?.data) {
        stopCamera();
        setManualId(code.data.toUpperCase());
        verifyCode(code.data);
        return;
      }
    }
    rafRef.current = requestAnimationFrame(scanFrame);
  };

  const startCamera = async () => {
    setCameraError('');
    setResult(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not supported on this browser. Use manual ID lookup or upload a pass screenshot.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setScanning(true);
      rafRef.current = requestAnimationFrame(scanFrame);
    } catch {
      setCameraError('Could not access camera. Check browser camera permissions or enter the ID manually.');
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const canvas = canvasRef.current;
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(data.data, data.width, data.height);
      if (code?.data) {
        setManualId(code.data.toUpperCase());
        verifyCode(code.data);
      } else {
        setResult({ state: 'invalid', rawId: 'Image', error: 'No readable QR code found in uploaded image.' });
      }
    };
    img.src = URL.createObjectURL(file);
  };

  const handleMarkCheckedIn = async () => {
    if (!result?.record) return;
    await updateRegistrationStatus(result.record.id, 'checked_in');
    setResult((prev) => ({
      ...prev,
      state: 'checked_in',
      record: { ...prev.record, status: 'checked_in' },
    }));
  };

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      {/* Scanner Card */}
      <div className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">QR Pass Scanner</h3>
            <p className="text-xs text-slate-500">Point your device camera at a participant’s digital pass QR code.</p>
          </div>
          {scanning ? (
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 px-3.5 py-2 text-xs font-bold text-white"
            >
              <StopCircle className="h-4 w-4" />
              Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 px-3.5 py-2 text-xs font-bold text-white"
            >
              <Camera className="h-4 w-4" />
              Start Camera
            </button>
          )}
        </div>

        <div className="relative aspect-[4/3] rounded-2xl bg-slate-900 overflow-hidden flex items-center justify-center">
          <video ref={videoRef} playsInline muted className={`w-full h-full object-cover ${scanning ? 'block' : 'hidden'}`} />
          {!scanning && (
            <div className="text-center text-slate-300 px-6">
              <Camera className="h-10 w-10 mx-auto mb-2 opacity-60" />
              <p className="text-xs">Camera preview appears here when scanning starts</p>
            </div>
          )}
          {scanning && (
            <div className="pointer-events-none absolute inset-10 border-2 border-amber-300/90 rounded-2xl shadow-[0_0_0_999px_rgba(0,0,0,0.35)]" />
          )}
        </div>
        <canvas ref={canvasRef} className="hidden" />

        {cameraError && (
          <p className="text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
            {cameraError}
          </p>
        )}

        {/* Upload QR Image + Manual lookup */}
        <div className="pt-2 border-t border-slate-100 space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              verifyCode(manualId);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={manualId}
              onChange={(e) => setManualId(e.target.value.toUpperCase())}
              placeholder="Or enter Registration ID (e.g. SKT27-XXXXXX)"
              className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono uppercase focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100"
            />
            <button
              type="submit"
              disabled={verifying || !manualId.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0c2340] hover:bg-slate-800 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
            >
              <Search className="h-4 w-4" />
              Verify
            </button>
          </form>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-orange-600 cursor-pointer">
            <Upload className="h-4 w-4" />
            <span>Upload QR screenshot instead</span>
            <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
          </label>
        </div>
      </div>

      {/* Verification Status Result Card */}
      <div className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-sm flex flex-col justify-center">
        {!result ? (
          <div className="text-center py-12 text-slate-400">
            <Search className="h-10 w-10 mx-auto mb-3 opacity-50" />
            <p className="text-sm font-semibold text-slate-600">Ready to Verify</p>
            <p className="text-xs mt-1">Scan a QR pass or type a Registration ID to check validity.</p>
          </div>
        ) : result.state === 'invalid' ? (
          <div className="text-center py-8">
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-600">
              <XCircle className="h-9 w-9" />
            </div>
            <h4 className="text-xl font-extrabold text-red-700">INVALID PASS</h4>
            <p className="font-mono text-sm text-slate-600 mt-1">{result.rawId}</p>
            <p className="text-xs text-slate-500 mt-2">
              {result.error || 'No registration record matches this identifier.'}
            </p>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-3 mb-5">
              {result.state === 'valid' ? (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                  <AlertTriangle className="h-8 w-8" />
                </div>
              )}
              <div>
                <h4
                  className={`text-xl font-extrabold ${
                    result.state === 'valid' ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {result.state === 'valid'
                    ? 'VALID PASS'
                    : result.state === 'checked_in'
                    ? 'ALREADY CHECKED IN'
                    : 'CANCELLED PASS'}
                </h4>
                <p className="font-mono text-xs font-bold text-slate-500">{result.record.registrationId}</p>
              </div>
            </div>

            <dl className="space-y-2.5 text-sm border-y border-slate-100 py-4 mb-5">
              {[
                ['Participant', result.record.fullName],
                ['Roll Number', result.record.rollNumber],
                ['Department', `${result.record.department} (${result.record.academicYear})`],
                ['Event', result.record.eventName],
                ['Phone', result.record.phone],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="font-semibold text-slate-900 text-right">{v}</dd>
                </div>
              ))}
            </dl>

            {result.state === 'valid' && (
              <button
                type="button"
                onClick={handleMarkCheckedIn}
                className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 py-3.5 text-sm font-bold text-white shadow-lg transition-colors"
              >
                Confirm Entry & Check In
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
