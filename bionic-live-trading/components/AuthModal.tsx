
import React, { useState, useEffect } from 'react';
import { Lock, ArrowRight, AlertCircle, Eye, EyeOff } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  correctPassword?: string;
}

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess, correctPassword = 'admin' }) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(false);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setError(false);
      setShowPassword(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === correctPassword) {
      onSuccess();
      setPassword('');
      setError(false);
      setShowPassword(false);
    } else {
      setError(true);
      // Don't clear password immediately on error to allow user to see what they typed if they want (with eye toggle)
      // or to just correct a typo.
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#0f1116] w-full max-w-sm rounded-2xl border border-white/10 shadow-2xl p-6 animate-in zoom-in-95 duration-200 relative">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-600 hover:text-slate-400 p-2"
        >
          <span className="sr-only">Close</span>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
        </button>

        <div className="flex flex-col items-center mb-6">
          <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center mb-4 border border-white/5">
            <Lock className="w-5 h-5 text-slate-400" />
          </div>
          <h3 className="text-lg font-bold text-white">Admin Access</h3>
          <p className="text-xs text-slate-500 mt-1">Enter password to manage backend</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <input 
              type={showPassword ? "text" : "password"}
              name="admin-password"
              autoComplete="off" 
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(false);
              }}
              placeholder="••••••••"
              className={`w-full bg-[#06070a] border rounded-xl pl-4 pr-12 py-3 text-base text-white focus:outline-none transition-all ${error ? 'border-secondary/50 focus:border-secondary' : 'border-white/10 focus:border-primary/50'}`}
              autoFocus
            />
            <button 
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors p-1"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          
          {error && (
            <div className="flex items-center gap-2 text-secondary text-[10px] font-bold uppercase tracking-wider justify-center bg-secondary/10 py-2 rounded-lg">
              <AlertCircle className="w-3 h-3" /> Access Denied
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 pt-2">
             <button 
              type="button"
              onClick={onClose}
              className="py-3 rounded-xl font-bold text-xs text-slate-400 hover:bg-white/5 transition-colors border border-transparent hover:border-white/5"
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="bg-white text-black py-3 rounded-xl font-black text-xs uppercase tracking-wider hover:bg-slate-200 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-white/10"
            >
              Unlock <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AuthModal;
