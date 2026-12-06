/**
 * Spec 058 F4: the shared frame of the Privacy Policy and the Terms and Conditions pages, and the two pages that use it.
 */
import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { ContactInfo, LegalPage, Section, Subsection } from "@/components/legal/LegalPage";
import PrivacyPolicyPage from "@/app/privacy-policy/page";
import TermsAndConditionsPage from "@/app/terms-and-conditions/page";

const frame = (footerGap: "tight" | "loose" = "tight") => (
  <LegalPage
    title="Sample Policy"
    lastUpdated="January 2, 2027"
    contents={[
      { id: "one", label: "1. One" },
      { id: "two", label: "2. Two" },
    ]}
    acknowledgement="You have read this."
    footerGap={footerGap}
    footerLinks={[
      { href: "/", label: "Return to Home", tapLink: true, small: true },
      { href: "/other", label: "Other page" },
    ]}
  >
    <Section id="one" title="1. One">
      <p>First section</p>
      <Subsection title="1.1 Part">
        <p>A part</p>
      </Subsection>
    </Section>
    <Section id="two" title="2. Two">
      <ContactInfo label="Phone" value="+92 300 0000000" />
    </Section>
  </LegalPage>
);

describe("LegalPage", () => {
  it("shows the title and the update date, and repeats the date in the closing note", () => {
    render(frame());
    expect(screen.getByRole("heading", { level: 1, name: "Sample Policy" })).toBeInTheDocument();
    expect(screen.getAllByText(/Last Updated:/)).toHaveLength(2);
    expect(screen.getAllByText("January 2, 2027")).toHaveLength(1);
    expect(screen.getByText(/Last Updated: January 2, 2027/)).toBeInTheDocument();
    expect(screen.getByText("You have read this.")).toBeInTheDocument();
  });

  it("lists the contents as links to the sections' ids", () => {
    render(frame());
    const nav = screen.getByRole("navigation");
    const links = within(nav).getAllByRole("link");
    expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["1. One", "#one"],
      ["2. Two", "#two"],
    ]);
    expect(document.getElementById("one")).toBeInTheDocument();
    expect(document.getElementById("two")).toBeInTheDocument();
  });

  it("renders sections, subsections and contact rows", () => {
    render(frame());
    expect(screen.getByRole("heading", { level: 2, name: "1. One" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "1.1 Part" })).toBeInTheDocument();
    expect(screen.getByText("Phone:")).toBeInTheDocument();
    expect(screen.getByText("+92 300 0000000")).toBeInTheDocument();
  });

  it("keeps each footer link's own touch area and text size", () => {
    render(frame());
    const home = screen.getByRole("link", { name: "Return to Home" });
    const other = screen.getByRole("link", { name: "Other page" });
    expect(home).toHaveAttribute("href", "/");
    expect(home.className).toContain("tap-link");
    expect(home.className).toContain("text-sm");
    expect(other.className).not.toContain("tap-link");
    expect(other.className).not.toContain("text-sm");
  });

  it("sets the space above the closing note from footerGap", () => {
    const { container, rerender } = render(frame("tight"));
    const note = () => container.querySelector(".border-t.border-gray-200");
    expect(note()).toHaveClass("mt-8");
    rerender(frame("loose"));
    expect(note()).toHaveClass("mt-12");
  });
});

describe("the legal pages", () => {
  it.each([
    ["Privacy Policy", PrivacyPolicyPage, 11, "Return to Home", "View Terms & Conditions"],
    ["Terms and Conditions", TermsAndConditionsPage, 14, "Return to Home", null],
  ] as const)("%s: title, contents and anchors agree", (title, Page, count, homeLink, extra) => {
    render(<Page />);
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    const links = within(screen.getByRole("navigation")).getAllByRole("link");
    expect(links).toHaveLength(count);
    // every contents entry leads to a section that exists
    for (const link of links) {
      const id = link.getAttribute("href")!.slice(1);
      expect(document.getElementById(id), `section #${id}`).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: homeLink })).toHaveAttribute("href", "/");
    if (extra) {
      expect(screen.getByRole("link", { name: extra })).toHaveAttribute(
        "href",
        "/terms-and-conditions",
      );
    }
  });
});
