import { useState, type FormEvent } from "react";
import {
  Lock,
  Mail,
  User,
  KeyRound,
  ShieldCheck,
  ArrowRight,
  Eye,
  EyeOff,
} from "lucide-react";
import { loginAdmin, registerAdmin, setAuthToken } from "../lib/adminApi";

interface AuthGateProps {
  onAuthenticated: () => void;
}

export function AuthGate({ onAuthenticated }: AuthGateProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [adminSecret, setAdminSecret] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === "login") {
        await loginAdmin(email, password);
        onAuthenticated();
      } else {
        await registerAdmin(name, email, password, adminSecret);
        setMode("login");
        setPassword("");
        setAdminSecret("");
        setError("Account created. Sign in with your credentials.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  function handlePreviewAccess() {
    setAuthToken("preview-session");
    onAuthenticated();
  }

  return (
    <div className="min-h-screen bg-[#0F172A] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="inline-block px-2.5 py-1 rounded-full bg-red-600/10 text-red-600 text-[10px] font-black uppercase tracking-widest">
              Admin Console
            </span>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase mt-2">
              CHICO Technical<span className="text-orange-500">.</span>
            </h1>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-white border border-slate-200 p-1.5 flex items-center justify-center shadow-sm shrink-0">
            <img
              src="/chicotechLogo.png"
              alt="Chico Technical Works"
              className="h-full w-full object-contain"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-100">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider transition cursor-pointer ${
              mode === "login"
                ? "bg-[#0939D6] text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider transition cursor-pointer ${
              mode === "register"
                ? "bg-[#0939D6] text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Quadri Adegbenga Nelson"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#0939D6]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Admin Secret Key
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="password"
                    required
                    value={adminSecret}
                    onChange={(e) => setAdminSecret(e.target.value)}
                    placeholder="Enter registration secret"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#0939D6]"
                  />
                </div>
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@chicotechnicalworks.com"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#0939D6]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#0939D6]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="text-slate-400 hover:text-slate-700 absolute right-3.5 top-3.5 cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 rounded-2xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <span>
              {loading
                ? "Processing..."
                : mode === "login"
                ? "Sign In"
                : "Create Account"}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <ShieldCheck className="w-4 h-4 text-[#0939D6]" />
            Protected Workspace
          </span>
          <button
            type="button"
            onClick={handlePreviewAccess}
            className="text-[11px] font-bold text-[#0939D6] hover:underline cursor-pointer"
          >
            Preview Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}

// import { useState, type FormEvent } from "react";
// import {
//   Lock,
//   Mail,
//   User,
//   ShieldCheck,
//   ArrowRight,
//   Eye,
//   EyeOff,
// } from "lucide-react";
// import { loginAdmin, registerAdmin, setAuthToken } from "../lib/adminApi";

// interface AuthGateProps {
//   onAuthenticated: () => void;
// }

// export function AuthGate({ onAuthenticated }: AuthGateProps) {
//   const [mode, setMode] = useState<"login" | "register">("login");
//   const [name, setName] = useState("");
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [showPassword, setShowPassword] = useState(false);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState<string | null>(null);

//   async function handleSubmit(e: FormEvent) {
//     e.preventDefault();
//     setError(null);
//     setLoading(true);

//     try {
//       if (mode === "login") {
//         await loginAdmin(email, password);
//         onAuthenticated();
//       } else {
//         await registerAdmin(name, email, password);
//         setMode("login");
//         setPassword("");
//         setError("Account created. Sign in with your credentials.");
//       }
//     } catch (err: unknown) {
//       setError(err instanceof Error ? err.message : "Authentication failed.");
//     } finally {
//       setLoading(false);
//     }
//   }

//   function handlePreviewAccess() {
//     setAuthToken("preview-session");
//     onAuthenticated();
//   }

//   return (
//     <div className="min-h-screen bg-[#0F172A] flex items-center justify-center p-4 sm:p-6">
//       <div className="w-full max-w-md glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
//         <div className="flex items-center justify-between">
//           <div>
//             <span className="inline-block px-2.5 py-1 rounded-full bg-red-600/10 text-red-600 text-[10px] font-black uppercase tracking-widest">
//               Admin Console
//             </span>
//             <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase mt-2">
//               CHICO Technical<span className="text-orange-500">.</span>
//             </h1>
//           </div>
//           <div className="h-11 w-11 rounded-2xl bg-[#1E40AF] text-white flex items-center justify-center font-black text-sm shadow-md">
//             CTW
//           </div>
//         </div>

//         <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-100">
//           <button
//             type="button"
//             onClick={() => {
//               setMode("login");
//               setError(null);
//             }}
//             className={`py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider transition cursor-pointer ${
//               mode === "login"
//                 ? "bg-slate-900 text-white shadow-sm"
//                 : "text-slate-600 hover:text-slate-900"
//             }`}
//           >
//             Sign In
//           </button>
//           <button
//             type="button"
//             onClick={() => {
//               setMode("register");
//               setError(null);
//             }}
//             className={`py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider transition cursor-pointer ${
//               mode === "register"
//                 ? "bg-slate-900 text-white shadow-sm"
//                 : "text-slate-600 hover:text-slate-900"
//             }`}
//           >
//             Sign Up
//           </button>
//         </div>

//         {error && (
//           <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
//             {error}
//           </div>
//         )}

//         <form onSubmit={handleSubmit} className="space-y-4">
//           {mode === "register" && (
//             <div className="space-y-1.5">
//               <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
//                 Full Name
//               </label>
//               <div className="relative">
//                 <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
//                 <input
//                   type="text"
//                   required
//                   value={name}
//                   onChange={(e) => setName(e.target.value)}
//                   placeholder="Quadri Adegbenga Nelson"
//                   className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#1E40AF]"
//                 />
//               </div>
//             </div>
//           )}

//           <div className="space-y-1.5">
//             <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
//               Email Address
//             </label>
//             <div className="relative">
//               <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
//               <input
//                 type="email"
//                 required
//                 value={email}
//                 onChange={(e) => setEmail(e.target.value)}
//                 placeholder="admin@chicotechnicalworks.com"
//                 className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#1E40AF]"
//               />
//             </div>
//           </div>

//           <div className="space-y-1.5">
//             <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
//               Password
//             </label>
//             <div className="relative">
//               <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
//               <input
//                 type={showPassword ? "text" : "password"}
//                 required
//                 value={password}
//                 onChange={(e) => setPassword(e.target.value)}
//                 placeholder="••••••••"
//                 className="w-full pl-10 pr-10 py-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#1E40AF]"
//               />
//               <button
//                 type="button"
//                 onClick={() => setShowPassword((prev) => !prev)}
//                 className="text-slate-400 hover:text-slate-700 absolute right-3.5 top-3.5 cursor-pointer"
//                 aria-label="Toggle password visibility"
//               >
//                 {showPassword ? (
//                   <EyeOff className="w-4 h-4" />
//                 ) : (
//                   <Eye className="w-4 h-4" />
//                 )}
//               </button>
//             </div>
//           </div>

//           <button
//             type="submit"
//             disabled={loading}
//             className="w-full py-3.5 px-4 rounded-2xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition cursor-pointer"
//           >
//             <span>
//               {loading
//                 ? "Processing..."
//                 : mode === "login"
//                 ? "Sign In"
//                 : "Create Account"}
//             </span>
//             <ArrowRight className="w-4 h-4" />
//           </button>
//         </form>

//         <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between">
//           <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
//             <ShieldCheck className="w-4 h-4 text-[#1E40AF]" />
//             Protected Workspace
//           </span>
//           <button
//             type="button"
//             onClick={handlePreviewAccess}
//             className="text-[11px] font-bold text-[#1E40AF] hover:underline cursor-pointer"
//           >
//             Preview Dashboard
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// }