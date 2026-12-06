/**
 * Spec 058 F2: the sign-in, sign-up, forgot-password and reset-password pages share their frame, their field styles,
 * the password box with its show/hide button and the strength list.
 *
 * Nothing a visitor sees may change, so the HTML of every page is pinned in the states a visitor can reach (snapshots
 * written from the old code), and a few plain statements say what the pages do.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useSearchParams } from "next/navigation";

const loginUserAction = vi.fn();
const resendVerificationEmail = vi.fn();
const registerUser = vi.fn();
const requestPasswordReset = vi.fn();
const resetPassword = vi.fn();

vi.mock("@/app/actions/auth-nextauth", () => ({
  loginUserAction: (...a: unknown[]) => loginUserAction(...a),
  resendVerificationEmail: (...a: unknown[]) => resendVerificationEmail(...a),
}));
vi.mock("@/app/actions/auth", () => ({
  registerUser: (...a: unknown[]) => registerUser(...a),
  resendVerificationEmail: (...a: unknown[]) => resendVerificationEmail(...a),
  requestPasswordReset: (...a: unknown[]) => requestPasswordReset(...a),
  resetPassword: (...a: unknown[]) => resetPassword(...a),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import LoginPage from "@/app/(protected)/login/page";
import RegisterPage from "@/app/(protected)/register/page";
import ForgotPasswordPage from "@/app/(protected)/forgot-password/page";
import ResetPasswordPage from "@/app/(protected)/reset-password/page";

const query = (qs: string) =>
  vi.mocked(useSearchParams).mockReturnValue(new URLSearchParams(qs) as never);
const field = (container: HTMLElement, id: string) =>
  container.querySelector(`#${id}`) as HTMLInputElement;
const GOOD = "Abcdef1!";

beforeEach(() => {
  vi.clearAllMocks();
  query("");
});

describe("sign in", () => {
  it("opens empty", () => {
    const { container } = render(<LoginPage />);
    expect(container).toMatchSnapshot();
  });
  it("shows the password when asked, and hides it again", async () => {
    const user = userEvent.setup();
    const { container } = render(<LoginPage />);
    await user.type(field(container, "page-password"), "secret");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(field(container, "page-password")).toHaveAttribute("type", "text");
    expect(container).toMatchSnapshot("password shown");
    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(field(container, "page-password")).toHaveAttribute("type", "password");
  });
  it("refuses an empty form and says what is missing", async () => {
    const user = userEvent.setup();
    const { container } = render(<LoginPage />);
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(screen.getByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect(loginUserAction).not.toHaveBeenCalled();
    expect(container).toMatchSnapshot();
  });
  it("shows what the server said when the sign-in fails", async () => {
    const user = userEvent.setup();
    loginUserAction.mockResolvedValue({ success: false, error: "Invalid email or password" });
    const { container } = render(<LoginPage />);
    await user.type(field(container, "page-email"), "a@b.co");
    await user.type(field(container, "page-password"), "wrong");
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    expect(await screen.findByText("Invalid email or password")).toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });
  it("offers to send the verification mail again when the email is not verified", async () => {
    const user = userEvent.setup();
    loginUserAction.mockResolvedValue({ success: false, error: "Please verify your email first" });
    const { container } = render(<LoginPage />);
    await user.type(field(container, "page-email"), "a@b.co");
    await user.type(field(container, "page-password"), "x");
    await user.click(screen.getByRole("button", { name: /sign in/i }));
    await screen.findByText("Please verify your email first");
    expect(container).toMatchSnapshot();
  });
  it("tells a visitor whose Google sign-in was cancelled", () => {
    query("error=oauth_denied");
    const { container } = render(<LoginPage />);
    expect(screen.getByText("Google sign-in was cancelled.")).toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });
  it("tells a visitor whose session ended, and one who changed the password", () => {
    query("error=SessionExpired");
    const first = render(<LoginPage />);
    expect(first.container).toMatchSnapshot("session expired");
    first.unmount();
    query("error=PasswordChanged");
    const second = render(<LoginPage />);
    expect(second.container).toMatchSnapshot("password changed");
  });
});

describe("sign up", () => {
  it("opens empty", () => {
    const { container } = render(<RegisterPage />);
    expect(container).toMatchSnapshot();
  });
  it("shows the strength bars and the rule list as the password is typed", async () => {
    const user = userEvent.setup();
    const { container } = render(<RegisterPage />);
    await user.type(field(container, "page-password"), "abc");
    expect(container).toMatchSnapshot("weak password");
    await user.clear(field(container, "page-password"));
    await user.type(field(container, "page-password"), GOOD);
    expect(container).toMatchSnapshot("strong password");
  });
  it("shows both password boxes with their own buttons", async () => {
    const user = userEvent.setup();
    const { container } = render(<RegisterPage />);
    await user.click(screen.getByRole("button", { name: "Show password" }));
    await user.click(screen.getByRole("button", { name: "Show confirm password" }));
    expect(field(container, "page-password")).toHaveAttribute("type", "text");
    expect(field(container, "page-confirm-password")).toHaveAttribute("type", "text");
    expect(container).toMatchSnapshot();
  });
  it("refuses an empty form", async () => {
    const user = userEvent.setup();
    const { container } = render(<RegisterPage />);
    await user.click(screen.getByRole("button", { name: /create account/i }));
    expect(screen.getByText("Full name is required")).toBeInTheDocument();
    expect(registerUser).not.toHaveBeenCalled();
    expect(container).toMatchSnapshot();
  });
  it("shows what the server said when it refuses", async () => {
    const user = userEvent.setup();
    registerUser.mockResolvedValue({ success: false, message: "Email already registered" });
    const { container } = render(<RegisterPage />);
    await user.type(field(container, "page-full-name"), "Ali Khan");
    await user.type(field(container, "page-email"), "ali@example.test");
    await user.type(field(container, "page-phone"), "03001234567");
    await user.type(field(container, "page-password"), GOOD);
    await user.type(field(container, "page-confirm-password"), GOOD);
    await user.click(container.querySelector('input[type="checkbox"]') as HTMLElement);
    await user.click(screen.getByRole("button", { name: /create account/i }));
    expect(await screen.findByText("Email already registered")).toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });
  it("says to check the email once the account is made", async () => {
    const user = userEvent.setup();
    registerUser.mockResolvedValue({ success: true });
    const { container } = render(<RegisterPage />);
    await user.type(field(container, "page-full-name"), "Ali Khan");
    await user.type(field(container, "page-email"), "ali@example.test");
    await user.type(field(container, "page-phone"), "03001234567");
    await user.type(field(container, "page-password"), GOOD);
    await user.type(field(container, "page-confirm-password"), GOOD);
    await user.click(container.querySelector('input[type="checkbox"]') as HTMLElement);
    await user.click(screen.getByRole("button", { name: /create account/i }));
    await screen.findByText("Check Your Email");
    expect(container).toMatchSnapshot();
  });
});

describe("forgot password", () => {
  it("opens empty", () => {
    const { container } = render(<ForgotPasswordPage />);
    expect(container).toMatchSnapshot();
  });
  it("refuses an empty or malformed email", async () => {
    const user = userEvent.setup();
    const { container } = render(<ForgotPasswordPage />);
    await user.click(screen.getByRole("button", { name: /send/i }));
    expect(screen.getByText("Email is required")).toBeInTheDocument();
    expect(container).toMatchSnapshot("empty");
    await user.type(field(container, "page-email-address"), "a@b");
    await user.click(screen.getByRole("button", { name: /send/i }));
    expect(screen.getByText("Enter a valid email")).toBeInTheDocument();
    expect(requestPasswordReset).not.toHaveBeenCalled();
  });
  it("shows what the server said when it fails", async () => {
    const user = userEvent.setup();
    requestPasswordReset.mockResolvedValue({ success: false, message: "Try again later" });
    const { container } = render(<ForgotPasswordPage />);
    await user.type(field(container, "page-email-address"), "a@b.co");
    await user.click(screen.getByRole("button", { name: /send/i }));
    expect(await screen.findByText("Try again later")).toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });
  it("says the link was sent", async () => {
    const user = userEvent.setup();
    requestPasswordReset.mockResolvedValue({ success: true, message: "ok" });
    const { container } = render(<ForgotPasswordPage />);
    await user.type(field(container, "page-email-address"), "a@b.co");
    await user.click(screen.getByRole("button", { name: /send/i }));
    await waitFor(() => expect(requestPasswordReset).toHaveBeenCalledWith("a@b.co"));
    await screen.findByText("Check your inbox");
    expect(container).toMatchSnapshot();
  });
});

describe("reset password", () => {
  it("without a link token says the link is invalid", () => {
    const { container } = render(<ResetPasswordPage />);
    expect(screen.getByText("Invalid Link")).toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });
  it("with a token opens empty", () => {
    query("token=abc");
    const { container } = render(<ResetPasswordPage />);
    expect(container).toMatchSnapshot();
  });
  it("shows the rule list and the show/hide buttons", async () => {
    query("token=abc");
    const user = userEvent.setup();
    const { container } = render(<ResetPasswordPage />);
    await user.type(field(container, "page-new-password"), "Abc12");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    await user.click(screen.getByRole("button", { name: "Show confirm password" }));
    expect(container).toMatchSnapshot();
  });
  it("refuses passwords that do not match", async () => {
    query("token=abc");
    const user = userEvent.setup();
    const { container } = render(<ResetPasswordPage />);
    await user.type(field(container, "page-new-password"), GOOD);
    await user.type(field(container, "page-confirm-password"), GOOD + "x");
    await user.click(screen.getByRole("button", { name: /update|reset|set/i }));
    expect(screen.getByText("Passwords do not match")).toBeInTheDocument();
    expect(resetPassword).not.toHaveBeenCalled();
    expect(container).toMatchSnapshot();
  });
  it("shows what the server said when it fails", async () => {
    query("token=abc");
    resetPassword.mockResolvedValue({ success: false, message: "Link expired" });
    const user = userEvent.setup();
    const { container } = render(<ResetPasswordPage />);
    await user.type(field(container, "page-new-password"), GOOD);
    await user.type(field(container, "page-confirm-password"), GOOD);
    await user.click(screen.getByRole("button", { name: /update|reset|set/i }));
    expect(await screen.findByText("Link expired")).toBeInTheDocument();
    expect(container).toMatchSnapshot();
  });
  it("says the password was updated", async () => {
    query("token=abc");
    vi.useFakeTimers({ shouldAdvanceTime: true });
    resetPassword.mockResolvedValue({ success: true, message: "ok" });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { container } = render(<ResetPasswordPage />);
    await user.type(field(container, "page-new-password"), GOOD);
    await user.type(field(container, "page-confirm-password"), GOOD);
    await user.click(screen.getByRole("button", { name: /update|reset|set/i }));
    await screen.findByText("Password Updated");
    expect(container).toMatchSnapshot();
    vi.useRealTimers();
  });
});
