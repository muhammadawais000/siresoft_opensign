import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router";
import Parse from "parse";
import Alert from "../primitives/Alert";
import { appInfo } from "../constant/appinfo";
import { useDispatch } from "react-redux";
import { fetchAppInfo } from "../redux/reducers/infoReducer";
import {
  emailRegex,
} from "../constant/const";
import { useTranslation } from "react-i18next";
import Loader from "../primitives/Loader";
import AuthLayout from "../components/AuthLayout";

function ForgotPassword() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [state, setState] = useState({ email: "" });
  const [toast, setToast] = useState({ type: "", message: "" });
  const [isLoading, setIsLoading] = useState(false);
  const isSubmittingRef = useRef(false);

  const handleChange = (event) => {
    let { name, value } = event.target;
    if (name === "email") {
      value = value?.toLowerCase()?.replace(/\s/g, "");
    }
    setState({ ...state, [name]: value });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmittingRef.current) return;
    if (!emailRegex.test(state.email)) {
      alert(t("valid-email-alert"));
    } else {
      isSubmittingRef.current = true;
      setIsLoading(true);
      localStorage.setItem("appLogo", appInfo.applogo);
      localStorage.setItem("userSettings", JSON.stringify(appInfo.settings));
      if (state.email) {
        const username = state.email;
        try {
            await Parse.User.requestPasswordReset(username);
          setToast({ type: "success", message: t("reset-password-alert-1") });
        } catch (err) {
          console.log("err ", err.code);
          setToast({
            type: "danger",
            message: err.message || t("reset-password-alert-2")
          });
        } finally {
          isSubmittingRef.current = false;
          setIsLoading(false);
          setTimeout(() => setToast({ type: "", message: "" }), 1000);
        }
      }
    }
  };

  useEffect(() => {
    dispatch(fetchAppInfo());
    clearSession();
    // eslint-disable-next-line
  }, []);
  const clearSession = async () => {
    try {
      await Parse.User.logOut();
    } catch (err) {
      console.log("err while logging out ", err);
    }
  };
  return (
    <div>
      {isLoading && (
        <div className="fixed w-full h-full flex justify-center items-center bg-black bg-opacity-30 z-50">
          <Loader />
        </div>
      )}
      {toast?.message && <Alert type={toast.type}>{toast.message}</Alert>}
      <AuthLayout
        title={t("forgot-password")}
        subtitle={t("reset-password-alert-3")}
      >
        <form className="os-auth-form" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="email">{t("email")}</label>
            <input
              id="email"
              type="email"
              name="email"
              autoComplete="username"
              className="os-auth-input"
              placeholder="you@company.com"
              value={state.email}
              onChange={handleChange}
              onInvalid={(e) => e.target.setCustomValidity(t("input-required"))}
              onInput={(e) => e.target.setCustomValidity("")}
              required
            />
          </div>
          <button type="submit" className="os-auth-btn" disabled={isLoading}>
            {t("submit")}
          </button>
        </form>
        <p className="os-auth-switch">
          <NavLink to="/" replace>
            {t("login")}
          </NavLink>
        </p>
      </AuthLayout>
    </div>
  );
}

export default ForgotPassword;
