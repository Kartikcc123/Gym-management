import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Camera, CheckCircle, AlertCircle, Ban, Loader2, ScanLine
} from 'lucide-react';
import fitnessService from '../../../services/fitnessService';

const QrScannerModal = ({ isOpen, onClose, onSuccess }) => {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const scanningLockRef = useRef(false);

  const [cameraStatus, setCameraStatus] = useState('initializing'); // initializing | active | unsupported | denied
  const [cameraMessage, setCameraMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null); // { type: 'success' | 'duplicate' | 'error', text: string }

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const submitScannedCode = useCallback(
    async (rawCode) => {
      if (!rawCode || scanningLockRef.current) return;
      scanningLockRef.current = true;
      setSubmitting(true);
      setResult(null);

      try {
        const res = await fitnessService.scanCounterQr(rawCode.trim());
        stopCamera();
        setResult({
          type: 'success',
          text: res.message || 'Attendance marked successfully!',
        });
        if (onSuccess) onSuccess(res);
      } catch (err) {
        const status = err.response?.status;
        const msg = err.response?.data?.message || 'Invalid QR code. Please scan the counter QR.';

        if (status === 409 || err.response?.data?.alreadyCheckedIn) {
          // Same ID already scanned today -> stop camera & show blocked state
          stopCamera();
          setResult({
            type: 'duplicate',
            text: msg,
          });
        } else {
          setResult({
            type: 'error',
            text: msg,
          });
          // Allow scanning again after short delay on wrong QR
          setTimeout(() => {
            scanningLockRef.current = false;
          }, 1500);
        }
      } finally {
        setSubmitting(false);
      }
    },
    [onSuccess, stopCamera]
  );

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setResult(null);
      setSubmitting(false);
      scanningLockRef.current = false;
      return;
    }

    let cancelled = false;

    const startCamera = async () => {
      setCameraStatus('initializing');
      setCameraMessage('');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraStatus('unsupported');
        setCameraMessage('Camera access requires HTTPS or localhost in a mobile browser.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setCameraStatus('active');

        if ('BarcodeDetector' in window) {
          const detector = new window.BarcodeDetector({ formats: ['qr_code'] });

          const scanFrame = async () => {
            if (cancelled || !streamRef.current) return;
            if (!scanningLockRef.current && videoRef.current && videoRef.current.readyState === 4) {
              try {
                const barcodes = await detector.detect(videoRef.current);
                if (barcodes.length > 0 && barcodes[0].rawValue) {
                  await submitScannedCode(barcodes[0].rawValue);
                }
              } catch {
                // Ignore transient frame errors
              }
            }
            if (!cancelled && streamRef.current) {
              rafRef.current = requestAnimationFrame(scanFrame);
            }
          };

          rafRef.current = requestAnimationFrame(scanFrame);
        } else {
          setCameraMessage('Live camera is open, but QR scanning requires Chrome, Edge, or Android WebView.');
        }
      } catch {
        if (!cancelled) {
          setCameraStatus('denied');
          setCameraMessage('Camera permission denied or no camera available on this device.');
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [isOpen, stopCamera, submitScannedCode]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.94, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.94, y: 20, opacity: 0 }}
            className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl"
          >
            {/* Header */}
            <div className="p-5 border-b border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-red-600/15 text-red-500 rounded-xl">
                  <ScanLine size={20} />
                </div>
                <div>
                  <h3 className="text-white font-black uppercase tracking-tight text-base">
                    Scan Counter QR
                  </h3>
                  <p className="text-[11px] text-zinc-500">
                    Point camera at the reception QR to mark attendance
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-full bg-zinc-900 text-zinc-400 hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scanner Body — Pure Scan Only */}
            <div className="p-5 space-y-4">
              {result?.type === 'success' ? (
                <div className="py-8 text-center space-y-4">
                  <div className="w-16 h-16 mx-auto rounded-full bg-green-500/15 border border-green-500/40 flex items-center justify-center text-green-400">
                    <CheckCircle size={34} />
                  </div>
                  <div>
                    <h4 className="text-xl font-black text-white uppercase italic">
                      Attendance Marked!
                    </h4>
                    <p className="text-sm text-zinc-400 mt-1">{result.text}</p>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl text-sm transition-colors"
                  >
                    Done
                  </button>
                </div>
              ) : result?.type === 'duplicate' ? (
                <div className="py-8 text-center space-y-4">
                  <div className="w-16 h-16 mx-auto rounded-full bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400">
                    <Ban size={34} />
                  </div>
                  <div>
                    <h4 className="text-xl font-black text-white uppercase italic">
                      Already Scanned Today
                    </h4>
                    <p className="text-sm text-zinc-400 mt-1">{result.text}</p>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-3 rounded-xl text-sm transition-colors"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <>
                  {/* Live Camera Viewport */}
                  <div className="relative aspect-square w-full max-h-80 mx-auto rounded-2xl overflow-hidden bg-black border border-zinc-800 flex items-center justify-center">
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className={`w-full h-full object-cover ${cameraStatus === 'active' ? 'block' : 'hidden'}`}
                    />

                    {cameraStatus === 'active' && (
                      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                        <div className="w-52 h-52 border-2 border-red-500 rounded-2xl relative shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]">
                          <motion.div
                            animate={{ y: [10, 188, 10] }}
                            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                            className="h-0.5 w-full bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.9)]"
                          />
                        </div>
                      </div>
                    )}

                    {submitting && (
                      <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-2 text-white">
                        <Loader2 className="animate-spin text-red-500" size={30} />
                        <span className="text-xs font-bold uppercase tracking-wider">Marking Attendance...</span>
                      </div>
                    )}

                    {cameraStatus === 'initializing' && (
                      <div className="text-center text-zinc-400 space-y-2 p-6">
                        <Loader2 className="animate-spin mx-auto text-red-500" size={28} />
                        <p className="text-xs">Opening camera...</p>
                      </div>
                    )}

                    {(cameraStatus === 'denied' || cameraStatus === 'unsupported') && (
                      <div className="text-center text-zinc-400 space-y-2 p-6">
                        <Camera size={34} className="mx-auto text-zinc-600" />
                        <p className="text-xs leading-relaxed">{cameraMessage}</p>
                      </div>
                    )}
                  </div>

                  {cameraStatus === 'active' && !cameraMessage && (
                    <p className="text-xs text-zinc-500 text-center">
                      Attendance will be marked automatically once the QR code is detected.
                    </p>
                  )}

                  {cameraStatus === 'active' && cameraMessage && (
                    <p className="text-xs text-amber-400 text-center">{cameraMessage}</p>
                  )}

                  {result?.type === 'error' && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-red-900/20 border border-red-500/40 text-red-400 text-xs">
                      <AlertCircle size={16} className="shrink-0" />
                      <span>{result.text}</span>
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default QrScannerModal;
