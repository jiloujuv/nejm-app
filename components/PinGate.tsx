
import React, { useState, useEffect } from 'react';
import { ShieldAlert, Lock, Unlock, ArrowRight } from 'lucide-react';

interface PinGateProps {
    children: React.ReactNode;
}

const PIN_KEY = 'najm_fin_unlocked';
const SECRET_PIN = '199333';

const PinGate: React.FC<PinGateProps> = ({ children }) => {
    const [isUnlocked, setIsUnlocked] = useState<boolean>(false);
    const [pin, setPin] = useState('');
    const [error, setError] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // No longer checking sessionStorage to force PIN on every mount/refresh
        setLoading(false);
    }, []);

    const handleUnlock = (e: React.FormEvent) => {
        e.preventDefault();
        if (pin === SECRET_PIN) {
            setIsUnlocked(true);
            setError(false);
        } else {
            setError(true);
            setPin('');
            // Visual feedback reset
            setTimeout(() => setError(false), 2000);
        }
    };

    if (loading) return null;

    if (isUnlocked) {
        return <>{children}</>;
    }

    return (
        <div className="min-h-[70vh] flex items-center justify-center animate-in fade-in zoom-in duration-300">
            <div className="bg-white w-full max-w-md p-10 rounded-[2.5rem] shadow-2xl border border-gray-100 text-center space-y-8">
                <div className={`w-24 h-24 mx-auto rounded-3xl flex items-center justify-center transition-all duration-500 ${error ? 'bg-danger text-white animate-shake' : 'bg-najmPurple/10 text-najmPurple shadow-lg shadow-najmPurple/10'}`}>
                    {error ? <ShieldAlert size={48} /> : <Lock size={48} />}
                </div>

                <div className="space-y-2">
                    <h2 className="text-2xl font-black text-gray-800">القسم المالي محمي</h2>
                    <p className="text-gray-500 font-bold">يرجى إدخال الرقم السري للوصول للبيانات الحساسة</p>
                </div>

                <form onSubmit={handleUnlock} className="space-y-6">
                    <div className="relative">
                        <input
                            type="password"
                            value={pin}
                            onChange={(e) => setPin(e.target.value)}
                            placeholder="••••••"
                            autoFocus
                            className={`w-full px-6 py-5 bg-gray-50 border-2 rounded-2xl text-center text-3xl tracking-[1em] font-black focus:ring-4 outline-none transition-all ${error ? 'border-danger focus:ring-danger/10 text-danger' : 'border-gray-100 focus:border-najmPurple focus:ring-najmPurple/10 text-gray-800'}`}
                            maxLength={6}
                        />
                    </div>

                    {error && (
                        <p className="text-danger font-black text-sm flex items-center justify-center gap-2 animate-bounce">
                            <ShieldAlert size={16} /> الرمز الذي أدخلته غير صحيح
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={pin.length < 6}
                        className="w-full py-5 bg-najmPurple text-white rounded-2xl font-black shadow-xl shadow-najmPurple/20 flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:scale-100 overflow-hidden group"
                    >
                        <span>دخول للقسم المالي</span>
                        <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                    </button>
                </form>

                <p className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">Najm School Manager • Secure Access</p>
            </div>

            <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-8px); }
          75% { transform: translateX(8px); }
        }
        .animate-shake {
          animation: shake 0.3s cubic-bezier(.36,.07,.19,.97) both;
        }
      `}</style>
        </div>
    );
};

export default PinGate;
