/**
 * Spec 058 F2: the pieces the auth pages share.
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { FormError } from "@/components/auth/FormError";
import { PasswordField } from "@/components/auth/PasswordField";
import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { inputCls, labelCls } from "@/components/auth/authStyles";
import { PASSWORD_RULES, meetsAllPasswordRules, passwordStrength } from "@/lib/passwordRules";

describe("password rules", () => {
  it("lists five rules in the order shown to visitors", () => {
    expect(PASSWORD_RULES.map((r) => r.label)).toEqual([
      "At least 8 characters",
      "One uppercase letter",
      "One lowercase letter",
      "One number",
      "One special character",
    ]);
  });
  it("counts the rules a password meets", () => {
    expect(passwordStrength("")).toBe(0);
    expect(passwordStrength("abc")).toBe(1);
    expect(passwordStrength("abcdefgh")).toBe(2);
    expect(passwordStrength("Abcdefgh")).toBe(3);
    expect(passwordStrength("Abcdefg1")).toBe(4);
    expect(passwordStrength("Abcdef1!")).toBe(5);
  });
  it("meets all only with all five; a space or an underscore counts as special", () => {
    expect(meetsAllPasswordRules("Abcdef1!")).toBe(true);
    expect(meetsAllPasswordRules("Abcdef1_")).toBe(true);
    expect(meetsAllPasswordRules("Abcdef 1")).toBe(true);
    expect(meetsAllPasswordRules("Abcdefg1")).toBe(false);
    expect(meetsAllPasswordRules("abcdef1!")).toBe(false);
    expect(meetsAllPasswordRules("Ab1!")).toBe(false);
  });
});

describe("field styles", () => {
  it("an input with an error has a red border, one without has the navy focus ring", () => {
    expect(inputCls("Required")).toContain("border-red-300");
    expect(inputCls()).toContain("focus:border-ibd-navy");
    expect(inputCls("Required")).not.toContain("focus:border-ibd-navy");
  });
  it("labels are small capitals", () => {
    expect(labelCls).toContain("uppercase");
  });
});

describe("AuthLayout", () => {
  it("shows the mark, the heading, the line under it and the content", () => {
    render(
      <AuthLayout title="Welcome" subtitle="Sign in please">
        <p>Form here</p>
      </AuthLayout>,
    );
    expect(screen.getByRole("link", { name: "IBD" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("heading", { level: 1, name: "Welcome" })).toBeInTheDocument();
    expect(screen.getByText("Sign in please")).toBeInTheDocument();
    expect(screen.getByText("Form here")).toBeInTheDocument();
  });
  it("leaves the line out for an empty subtitle", () => {
    const { container } = render(
      <AuthLayout title="Invalid Link" subtitle="">
        <p>x</p>
      </AuthLayout>,
    );
    expect(container.querySelectorAll("h1 + p")).toHaveLength(0);
  });
});

describe("FormError", () => {
  it("draws nothing for an empty message, animated or not", () => {
    const a = render(<FormError message="" />);
    expect(a.container).toBeEmptyDOMElement();
    const b = render(<FormError message="" animated={false} />);
    expect(b.container).toBeEmptyDOMElement();
  });
  it("shows the message in the red box", () => {
    render(<FormError message="Wrong password" />);
    expect(screen.getByText("Wrong password")).toBeInTheDocument();
    render(<FormError message="Link expired" animated={false} />);
    expect(screen.getByText("Link expired").parentElement?.className).toContain("bg-red-50");
  });
});

describe("PasswordField", () => {
  const Harness = ({ onChange, ...props }: Partial<React.ComponentProps<typeof PasswordField>>) => {
    const [value, setValue] = useState("");
    return (
      <PasswordField
        id="pw"
        value={value}
        onChange={(v) => {
          setValue(v);
          onChange?.(v);
        }}
        autoComplete="new-password"
        {...props}
      />
    );
  };

  it("is hidden at first, with the autocomplete hint and the dots as placeholder", () => {
    render(<Harness />);
    const input = document.getElementById("pw") as HTMLInputElement;
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveAttribute("autocomplete", "new-password");
    expect(input).toHaveAttribute("placeholder", "••••••••");
  });
  it("passes what is typed", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await user.type(document.getElementById("pw") as HTMLElement, "ab");
    expect(onChange).toHaveBeenLastCalledWith("ab");
  });
  it("the button shows and hides it, is a toggle button and names what it shows", async () => {
    const user = userEvent.setup();
    render(<Harness toggleName="confirm password" />);
    const button = screen.getByRole("button", { name: "Show confirm password" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(button).toHaveAttribute("type", "button");
    await user.click(button);
    expect(document.getElementById("pw")).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide confirm password" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
  it("can be reached and used with the keyboard", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();
    expect(document.getElementById("pw")).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Show password" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(document.getElementById("pw")).toHaveAttribute("type", "text");
  });
  it("shows the error under it and turns the border red", () => {
    render(<Harness error="Password is required" />);
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect((document.getElementById("pw") as HTMLElement).className).toContain("border-red-300");
  });
  it("the sign-in page's fade is only on when asked", () => {
    const { rerender } = render(<Harness />);
    expect(screen.getByRole("button").className).not.toContain("transition-colors");
    rerender(<Harness fade />);
    expect(screen.getByRole("button").className).toContain("transition-colors");
  });
});

describe("PasswordStrength", () => {
  it("draws nothing for an empty password", () => {
    const { container } = render(<PasswordStrength password="" />);
    expect(container).toBeEmptyDOMElement();
  });
  it("colours the bars by how many rules are met: red up to two, amber at three, green above", () => {
    const bars = (pw: string) => {
      const { container, unmount } = render(<PasswordStrength password={pw} />);
      const colours = [...container.querySelectorAll(".h-1")].map(
        (b) => /bg-(red|amber|green)-400/.exec(b.className)?.[0] ?? "grey",
      );
      unmount();
      return colours;
    };
    expect(bars("abc")).toEqual(["bg-red-400", "grey", "grey", "grey", "grey"]);
    expect(bars("Abcdefgh")).toEqual([
      "bg-amber-400",
      "bg-amber-400",
      "bg-amber-400",
      "grey",
      "grey",
    ]);
    expect(bars("Abcdef1!")).toEqual(Array(5).fill("bg-green-400"));
  });
  it("lists every rule, darker when it is met", () => {
    render(<PasswordStrength password="abc" />);
    for (const rule of PASSWORD_RULES) expect(screen.getByText(rule.label)).toBeInTheDocument();
    expect(screen.getByText("One lowercase letter").className).toContain("text-gray-600");
    expect(screen.getByText("One number").className).toContain("text-gray-400");
  });
});
