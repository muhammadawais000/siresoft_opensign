import headerImage from "../assets/images/auth-header.jpg";
import SelectLanguage from "./pdf/SelectLanguage";
import { AUTH_APP_NAME } from "../constant/const";

// Shared shell for the login, sign up and forgot password pages.
const AuthLayout = ({ title, subtitle, children }) => (
  <div className="os-auth-page">
    <header
      className="os-auth-header"
      style={{ "--os-auth-header-image": `url("${headerImage}")` }}
    >
      <p className="os-auth-header-title">{AUTH_APP_NAME}</p>
    </header>
    <main className="os-auth-card" aria-labelledby="authHeading">
      <h1 id="authHeading" className="os-auth-heading">
        {title}
      </h1>
      {subtitle && <p className="os-auth-subtitle">{subtitle}</p>}
      {children}
    </main>
    <div className="os-auth-language">
      <SelectLanguage />
    </div>
  </div>
);

export default AuthLayout;
