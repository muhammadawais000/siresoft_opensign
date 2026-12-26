import { useEffect, useState } from "react";
import Parse from "parse";
import { appInfo } from "../constant/appinfo";
import { NavLink, useNavigate } from "react-router";
import {
  getAppLogo,
  openInNewTab,
  saveLanguageInLocal,
  usertimezone
} from "../constant/Utils";
import { useDispatch } from "react-redux";
import { showTenant } from "../redux/reducers/ShowTenant";
import Loader from "../primitives/Loader";
import { useTranslation } from "react-i18next";
import { AUTH_APP_NAME, emailRegex } from "../constant/const";
import AuthLayout from "../components/AuthLayout";

const AddAdmin = () => {
  const appName = "OpenSign™";
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [lengthValid, setLengthValid] = useState(false);
  const [caseDigitValid, setCaseDigitValid] = useState(false);
  const [specialCharValid, setSpecialCharValid] = useState(false);
  const [isAuthorize, setIsAuthorize] = useState(false);
  const [isSubscribeNews, setIsSubscribeNews] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const [state, setState] = useState({
    loading: false,
    alertType: "success",
    alertMsg: ""
  });
  const togglePasswordVisibility = () => setShowPassword(!showPassword);

  useEffect(() => {
    checkUserExist();
    // eslint-disable-next-line
  }, []);
  const checkUserExist = async () => {
    setState((prev) => ({ ...prev, loading: true }));
    try {
      const app = await getAppLogo();
      if (app?.error === "invalid_json") {
        setErrMsg(t("server-down", { appName: appName }));
      } else if (app?.user === "exist") {
        setErrMsg(t("admin-exists"));
      }
    } catch (err) {
      setErrMsg(t("something-went-wrong-mssg"));
      console.log("err in check user exist", err);
    } finally {
      setState((prev) => ({ ...prev, loading: false }));
    }
  };
  const clearStorage = async () => {
    try {
      await Parse.User.logOut();
    } catch (err) {
      console.log("Err while logging out", err);
    }
    const baseUrl = localStorage.getItem("baseUrl");
    const appid = localStorage.getItem("parseAppId");
    const applogo = localStorage.getItem("appLogo");
    const defaultmenuid = localStorage.getItem("defaultmenuid");
    const PageLanding = localStorage.getItem("PageLanding");
    const userSettings = localStorage.getItem("userSettings");
    const favicon = localStorage.getItem("favicon");

    localStorage.clear();
    saveLanguageInLocal(i18n);
    localStorage.setItem("baseUrl", baseUrl);
    localStorage.setItem("parseAppId", appid);
    localStorage.setItem("appLogo", applogo);
    localStorage.setItem("defaultmenuid", defaultmenuid);
    localStorage.setItem("PageLanding", PageLanding);
    localStorage.setItem("userSettings", userSettings);
    localStorage.setItem("baseUrl", baseUrl);
    localStorage.setItem("parseAppId", appid);
    localStorage.setItem("favicon", favicon);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!emailRegex.test(email)) {
      alert(t("valid-email-alert"));
      return;
    }
    if (!lengthValid || !caseDigitValid || !specialCharValid) return;

    setState({ loading: true });
    try {
      await clearStorage();
      const setupEmail = email.toLowerCase().replace(/\s/g, "");
      const userDetails = { name, email: setupEmail, phone, company, jobTitle };
      localStorage.setItem("userDetails", JSON.stringify(userDetails));

      const user = new Parse.User();
      user.set("name", name);
      user.set("email", setupEmail);
      user.set("password", password);
      user.set("phone", phone);
      user.set("username", setupEmail);

      let setupUser;
      try {
        setupUser = await user.save();
      } catch (error) {
        if (error.code !== Parse.Error.USERNAME_TAKEN) throw error;
        const existingProfile = await Parse.Cloud.run("getUserDetails", {
          email: setupEmail
        });
        if (existingProfile) {
          alert(t("already-exists-this-username"));
          return;
        }

        // Resume setup if an earlier attempt created the account but no profile.
        try {
          setupUser = await Parse.User.logIn(setupEmail, password);
        } catch (loginError) {
          if (loginError.code !== Parse.Error.OBJECT_NOT_FOUND)
            throw loginError;
          await Parse.User.requestPasswordReset(setupEmail);
          alert(t("verification-code-sent"));
          return;
        }
      }

      const sessionToken = setupUser.getSessionToken();
      const result = await Parse.Cloud.run(
        "addadmin",
        { userDetails: { ...userDetails, timezone: usertimezone } },
        { sessionToken }
      );
      if (!result?.sessionToken) {
        throw new Error(result?.message || t("something-went-wrong-mssg"));
      }
      if (isSubscribeNews) subscribeNewsletter();
      await handleNavigation(sessionToken);
    } catch (error) {
      alert(error.message);
    } finally {
      setState((prev) => ({ ...prev, loading: false }));
    }
  };
  const handleNavigation = async (sessionToken) => {
    const res = await Parse.User.become(sessionToken);
    if (res) {
      const _user = JSON.parse(JSON.stringify(res));
      // console.log("_user ", _user);
      localStorage.setItem("accesstoken", sessionToken);
      localStorage.setItem("UserInformation", JSON.stringify(_user));
      localStorage.setItem("accesstoken", _user.sessionToken);
      if (_user.ProfilePic) {
        localStorage.setItem("profileImg", _user.ProfilePic);
      } else {
        localStorage.setItem("profileImg", "");
      }
      // Check extended class user role and tenentId
      try {
        const userSettings = appInfo.settings;
        const extUser = await Parse.Cloud.run("getUserDetails");
        if (extUser) {
          const IsDisabled = extUser?.get("IsDisabled") || false;
          if (!IsDisabled) {
            const userRole = extUser?.get("UserRole");
            const menu =
              userRole && userSettings.find((menu) => menu.role === userRole);
            if (menu) {
              const _currentRole = userRole;
              const _role = _currentRole.replace("contracts_", "");
              localStorage.setItem("_user_role", _role);
              const extInfo_stringify = JSON.stringify([extUser]);
              localStorage.setItem("Extand_Class", extInfo_stringify);
              const extInfo = JSON.parse(JSON.stringify(extUser));
              localStorage.setItem("userEmail", extInfo?.Email);
              localStorage.setItem("username", extInfo?.Name);
              if (extInfo?.TenantId) {
                const tenant = {
                  Id: extInfo?.TenantId?.objectId || "",
                  Name: extInfo?.TenantId?.TenantName || ""
                };
                localStorage.setItem("TenantId", tenant?.Id);
                dispatch(showTenant(tenant?.Name));
                localStorage.setItem("TenantName", tenant?.Name);
              }
              localStorage.setItem("PageLanding", menu.pageId);
              localStorage.setItem("defaultmenuid", menu.menuId);
              localStorage.setItem("pageType", menu.pageType);
              setState({
                loading: false,
                alertType: "success",
                alertMsg: t("registered-user-successfully")
              });
              navigate(`/${menu.pageType}/${menu.pageId}`);
            } else {
              setState({
                loading: false,
                alertType: "danger",
                alertMsg: t("role-not-found")
              });
            }
          } else {
            setState({
              loading: false,
              alertType: "danger",
              alertMsg: t("do-not-access")
            });
          }
        }
      } catch (error) {
        console.log("error in fetch extuser", error);
        const msg = error.message || t("something-went-wrong-mssg");
        setState({ loading: false, alertType: "danger", alertMsg: msg });
      } finally {
        setTimeout(() => setState({ loading: false, alertMsg: "" }), 2000);
      }
    }
  };
  const handlePasswordChange = (e) => {
    const newPassword = e.target.value;
    setPassword(newPassword);
    // Check conditions separately
    setLengthValid(newPassword.length >= 8);
    setCaseDigitValid(
      /[a-z]/.test(newPassword) &&
        /[A-Z]/.test(newPassword) &&
        /\d/.test(newPassword)
    );
    setSpecialCharValid(/[!@#$%^&*()\-_=+{};:,<.>]/.test(newPassword));
  };
  const subscribeNewsletter = async () => {
    try {
      const params = { name: name, email: email, domain: window.location.host };
      await Parse.Cloud.run("newsletter", params);
      // console.log("newsletter ", newsletter);
    } catch (err) {
      console.log("err in subscribeNewsletter", err);
    }
  };
  if (state.loading) {
    return (
      <div className="h-screen flex justify-center items-center">
        <Loader />
      </div>
    );
  }
  if (errMsg) {
    return (
      <AuthLayout title={AUTH_APP_NAME} subtitle={errMsg}>
        <p className="os-auth-switch">
          <NavLink to="/" replace>
            {t("login")}
          </NavLink>
        </p>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout
      title={t("opensign-setup", { appName: AUTH_APP_NAME })}
      subtitle={t("create-your-account")}
    >
      <form className="os-auth-form" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="name">
            {t("name")} <span className="text-[red] text-[13px]">*</span>
          </label>
          <input
            id="name"
            type="text"
            className="os-auth-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onInvalid={(e) => e.target.setCustomValidity(t("input-required"))}
            onInput={(e) => e.target.setCustomValidity("")}
            required
          />
        </div>
        <div>
          <label htmlFor="email">
            {t("email")} <span className="text-[red] text-[13px]">*</span>
          </label>
          <input
            id="email"
            type="email"
            className="os-auth-input"
            value={email}
            onChange={(e) =>
              setEmail(e.target.value?.toLowerCase()?.replace(/\s/g, ""))
            }
            onInvalid={(e) => e.target.setCustomValidity(t("input-required"))}
            onInput={(e) => e.target.setCustomValidity("")}
            required
          />
        </div>
        <div>
          <label htmlFor="phone">
            {t("phone")} <span className="text-[red] text-[13px]">*</span>
          </label>
          <input
            id="phone"
            type="tel"
            className="os-auth-input"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            onInvalid={(e) => e.target.setCustomValidity(t("input-required"))}
            onInput={(e) => e.target.setCustomValidity("")}
            required
          />
        </div>
        <div>
          <label htmlFor="company">
            {t("company")} <span className="text-[red] text-[13px]">*</span>
          </label>
          <input
            id="company"
            type="text"
            className="os-auth-input"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            onInvalid={(e) => e.target.setCustomValidity(t("input-required"))}
            onInput={(e) => e.target.setCustomValidity("")}
            required
          />
        </div>
        <div>
          <label htmlFor="jobTitle">
            {t("job-title")} <span className="text-[red] text-[13px]">*</span>
          </label>
          <input
            id="jobTitle"
            type="text"
            className="os-auth-input"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            onInvalid={(e) => e.target.setCustomValidity(t("input-required"))}
            onInput={(e) => e.target.setCustomValidity("")}
            required
          />
        </div>
        <div>
          <label htmlFor="password">
            {t("password")} <span className="text-[red] text-[13px]">*</span>
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              className="os-auth-input os-auth-input-password"
              name="password"
              value={password}
              onChange={(e) => handlePasswordChange(e)}
              onInvalid={(e) => e.target.setCustomValidity(t("input-required"))}
              onInput={(e) => e.target.setCustomValidity("")}
              required
            />
            <button
              type="button"
              aria-label={t("toggle-password-visibility")}
              className="os-auth-eye"
              onClick={togglePasswordVisibility}
            >
              <i
                className={`fa-light ${showPassword ? "fa-eye-slash" : "fa-eye"}`}
              />
            </button>
          </div>
          {password.length > 0 && (
            <div className="mt-1 text-[11px]">
              <p
                className={`${lengthValid ? "text-green-600" : "text-red-600"}`}
              >
                {lengthValid ? "✓" : "✗"} {t("password-length")}
              </p>
              <p
                className={`${
                  caseDigitValid ? "text-green-600" : "text-red-600"
                }`}
              >
                {caseDigitValid ? "✓" : "✗"} {t("password-case")}
              </p>
              <p
                className={`${
                  specialCharValid ? "text-green-600" : "text-red-600"
                }`}
              >
                {specialCharValid ? "✓" : "✗"} {t("password-special-char")}
              </p>
            </div>
          )}
        </div>
        <div className="mt-2.5 ml-1 flex flex-row items-center">
          <input
            type="checkbox"
            className="op-checkbox op-checkbox-sm"
            id="termsandcondition"
            checked={isAuthorize}
            onChange={(e) => setIsAuthorize(e.target.checked)}
            onInvalid={(e) => e.target.setCustomValidity(t("input-required"))}
            onInput={(e) => e.target.setCustomValidity("")}
            required
          />
          <label
            className="text-xs cursor-pointer ml-1 mb-0"
            htmlFor="termsandcondition"
          >
            {t("agree")}
          </label>
          <span
            className="underline cursor-pointer ml-1"
            onClick={() =>
              openInNewTab("https://www.opensignlabs.com/terms-and-conditions")
            }
          >
            {t("term")}
          </span>
          <span>.</span>
        </div>
        <div className="mt-2.5 ml-1 flex flex-row items-center">
          <input
            type="checkbox"
            className="op-checkbox op-checkbox-sm"
            id="subscribetoopensign"
            checked={isSubscribeNews}
            onChange={(e) => setIsSubscribeNews(e.target.checked)}
          />
          <label
            className="text-xs cursor-pointer ml-1 mb-0"
            htmlFor="subscribetoopensign"
          >
            {t("subscribe-to-opensign")}
          </label>
        </div>
        <button type="submit" className="os-auth-btn">
          {t("next")}
        </button>
      </form>
    </AuthLayout>
  );
};

export default AddAdmin;
