import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  beginRender,
  expand,
  findAll,
  resetHarness,
  runEffects,
  textOf,
} from "./support/react-hook-harness";

import type { ReactElement, ReactNode } from "react";

const { mockSignUp, mockSignIn, mockFocus, location } = vi.hoisted(() => ({
  mockSignUp: vi.fn(),
  mockSignIn: vi.fn(),
  mockFocus: vi.fn(),
  location: { pathname: "/login", search: "", hash: "" },
}));

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  const { mockReact } = await import("./support/react-hook-harness");
  // The harness cannot step into a Suspense boundary, so render its children.
  return { ...mockReact(actual), Suspense: actual.Fragment };
});
vi.mock("react-dom", () => ({ flushSync: (run: () => void) => run() }));
vi.mock("next/navigation", () => ({
  usePathname: () => location.pathname,
  useSearchParams: () => new URLSearchParams(location.search),
}));
vi.mock("next/link", () => ({ default: "a" }));
vi.mock("@/lib/actions/auth", () => ({ signUp: mockSignUp, signIn: mockSignIn }));
vi.mock("@/lib/analytics/client", () => ({
  captureEvent: vi.fn(),
  captureClientException: vi.fn(),
}));
vi.mock("@/components/ui/tabs", () => ({
  Tabs: "tabs-root",
  TabsList: "tabs-list",
  TabsTrigger: "tabs-trigger",
  TabsContent: "tabs-content",
}));
vi.mock("@/app/(auth)/(tabs)/GoogleAuthButton", () => ({ default: "google-button" }));
vi.mock("@/app/(auth)/AuthErrorBanner", () => ({ default: "error-banner" }));

import AuthTabs from "@/app/(auth)/(tabs)/AuthTabs";
import AuthTabPanelsSkeleton from "@/app/(auth)/(tabs)/AuthTabPanelsSkeleton";

type AnyElement = ReactElement<Record<string, unknown>>;

const replaceState = vi.fn((_data: unknown, _unused: string, url: string) => {
  const parsed = new URL(url, "https://jgowns.test");
  location.pathname = parsed.pathname;
  location.search = parsed.search;
  location.hash = parsed.hash;
});
const documentStub = { title: "" };

function open(path: string): void {
  const url = new URL(path, "https://jgowns.test");
  location.pathname = url.pathname;
  location.search = url.search;
  location.hash = url.hash;
}

function render(): ReactNode {
  beginRender();
  return expand(React, React.createElement(AuthTabs));
}

function only(
  tree: ReactNode,
  match: (props: Record<string, unknown>, type: unknown) => boolean,
): AnyElement {
  const found = findAll(React, tree, match);
  expect(found).toHaveLength(1);
  return found[0];
}

const byType = (tree: ReactNode, type: string): AnyElement =>
  only(tree, (_props, own) => own === type);
// Matched on the field id and change handler: the label carries htmlFor instead.
const byId = (tree: ReactNode, id: string): AnyElement =>
  only(tree, (props) => props.id === id && typeof props.onChange === "function");
const activeTab = (tree: ReactNode): unknown => byType(tree, "tabs-root").props.value;

function clickTab(tree: ReactNode, tab: string): void {
  (byType(tree, "tabs-root").props.onValueChange as (value: string) => void)(tab);
}

function type(tree: ReactNode, id: string, value: string): void {
  (byId(tree, id).props.onChange as (event: unknown) => void)({ target: { value } });
}

function panel(tree: ReactNode, value: string): AnyElement {
  return only(tree, (props, own) => own === "tabs-content" && props.value === value);
}

async function submitRegister(tree: ReactNode): Promise<void> {
  const form = only(panel(tree, "register"), (_props, own) => own === "form");
  (form.props.onSubmit as (event: unknown) => void)({ preventDefault: () => {} });
  await new Promise((resolve) => setTimeout(resolve, 0));
}

const signInInstead = (tree: ReactNode): AnyElement[] =>
  findAll(React, tree, (props, own) => own === "button" && props.type === "button");

beforeEach(() => {
  resetHarness();
  vi.clearAllMocks();
  documentStub.title = "";
  vi.stubGlobal("window", { location, history: { replaceState } });
  vi.stubGlobal("document", documentStub);
});

describe("AuthTabs", () => {
  it.each([
    ["/register", "register", "Create account", "Sell your gown or save the ones you love"],
    ["/login", "login", "Sign in", "Sign in to manage your listings and saved gowns"],
  ])("opens %s on its own tab", (path, tab, heading, subtitle) => {
    open(path);

    const tree = render();

    expect(activeTab(tree)).toBe(tab);
    expect(textOf(React, byType(tree, "h1"))).toBe(heading);
    expect(textOf(React, tree)).toContain(subtitle);
    expect(byType(tree, "google-button").props.isRegistration).toBe(tab === "register");
  });

  it("switches both ways by replacing the address, keeping next and error", () => {
    open("/login?next=%2Fdashboard%2Fnew&error=auth");

    clickTab(render(), "register");
    let tree = render();

    expect(replaceState).toHaveBeenLastCalledWith(
      null,
      "",
      "/register?next=%2Fdashboard%2Fnew&error=auth",
    );
    expect(documentStub.title).toBe("Create Account | JGowns");
    expect(activeTab(tree)).toBe("register");
    expect(textOf(React, byType(tree, "h1"))).toBe("Create account");
    expect(byType(tree, "google-button").props).toMatchObject({
      next: "/dashboard/new",
      isRegistration: true,
    });
    expect(byType(tree, "error-banner").props.initialMessage).toBe(
      "We could not sign you in. Please try again.",
    );

    clickTab(tree, "login");
    tree = render();

    expect(replaceState).toHaveBeenLastCalledWith(
      null,
      "",
      "/login?next=%2Fdashboard%2Fnew&error=auth",
    );
    expect(documentStub.title).toBe("Sign In | JGowns");
    expect(byType(tree, "google-button").props).toMatchObject({
      next: "/dashboard/new",
      isRegistration: false,
    });
    expect(byType(tree, "error-banner").props.initialMessage).toBe(
      "We could not sign you in. Please try again.",
    );
  });

  it("keeps a sign-in error fragment the banner has not read yet", () => {
    open("/login?next=%2Fdashboard#error=access_denied&error_code=user_banned");

    clickTab(render(), "register");

    expect(replaceState).toHaveBeenLastCalledWith(
      null,
      "",
      "/register?next=%2Fdashboard#error=access_denied&error_code=user_banned",
    );
  });

  it("shows the error banner only on the sign-in tab, however often the tabs switch", () => {
    open("/login?error=auth");
    const wrapper = (tree: ReactNode): AnyElement =>
      only(
        tree,
        (props, own) =>
          own === "div" && (props.children as AnyElement | undefined)?.type === "error-banner",
      );
    const bannerHidden = (tree: ReactNode): unknown => wrapper(tree).props.hidden;

    expect(bannerHidden(render())).toBe(false);
    // With no message the banner renders nothing; an empty wrapper must not add a gap.
    expect(wrapper(render()).props.className).toContain("empty:hidden");

    for (let round = 0; round < 2; round += 1) {
      clickTab(render(), "register");
      expect(bannerHidden(render())).toBe(true);
      clickTab(render(), "login");
      expect(bannerHidden(render())).toBe(false);
    }
    expect(byType(render(), "error-banner").props.initialMessage).toBe(
      "We could not sign you in. Please try again.",
    );
  });

  it("drops an unsafe next", () => {
    open("/register?next=https%3A%2F%2Fevil.com");

    expect(byType(render(), "google-button").props.next).toBe("");
  });

  it("keeps both forms mounted with their own field ids and typed values", () => {
    open("/register");
    type(render(), "register-email", "seller@example.com");
    clickTab(render(), "login");
    type(render(), "email", "other@example.com");
    clickTab(render(), "register");

    const tree = render();

    expect(byId(tree, "register-email").props.value).toBe("seller@example.com");
    expect(byId(tree, "email").props.value).toBe("other@example.com");
    expect(panel(tree, "register").props.forceMount).toBe(true);
    expect(panel(tree, "login").props.forceMount).toBe(true);
    for (const id of ["email", "password", "register-email", "register-password", "phone"]) {
      byId(tree, id);
    }
  });

  it("offers the password reset on the sign-in tab only, with no cross links", () => {
    open("/login?next=%2Fdashboard");
    const tree = render();

    const links = (value: string): unknown[] =>
      findAll(React, panel(tree, value), (_props, own) => own === "a").map(
        (link) => link.props.href,
      );

    expect(links("login")).toEqual(["/forgot-password?next=%2Fdashboard"]);
    expect(links("register")).toEqual([]);
  });

  it("follows the address when a hidden card is shown again", () => {
    open("/login");
    clickTab(render(), "register");
    open("/login");
    render();

    runEffects();

    expect(activeTab(render())).toBe("login");
    expect(documentStub.title).toBe("Sign In | JGowns");
  });

  it("clears both passwords, but not the emails, when the card is left", () => {
    open("/register");
    type(render(), "register-email", "seller@example.com");
    type(render(), "register-password", "secret-1");
    type(render(), "password", "secret-2");
    render();

    runEffects().forEach((cleanup) => cleanup());
    const tree = render();

    expect(byId(tree, "register-password").props.value).toBe("");
    expect(byId(tree, "password").props.value).toBe("");
    expect(byId(tree, "register-email").props.value).toBe("seller@example.com");
  });

  it("locks the tabs while the Google redirect is pending", () => {
    open("/register");
    const locked = (tree: ReactNode): unknown[] =>
      findAll(React, tree, (_props, own) => own === "tabs-trigger").map(
        (trigger) => trigger.props.disabled,
      );
    const setPending = byType(render(), "google-button").props.onPendingChange as (
      isPending: boolean,
    ) => void;
    expect(locked(render())).toEqual([false, false]);

    setPending(true);
    expect(locked(render())).toEqual([true, true]);

    setPending(false);
    expect(locked(render())).toEqual([false, false]);
  });
});

describe("account already exists", () => {
  async function submitExisting(): Promise<ReactNode> {
    open("/register?next=%2Fdashboard%2Fnew");
    type(render(), "register-email", "seller@example.com");
    mockSignUp.mockResolvedValue({
      error: "An account with this email already exists.",
      reason: "account-exists",
    });
    await submitRegister(render());
    return render();
  }

  it("hands the submitted email to the sign-in tab and focuses the password", async () => {
    let tree: ReactNode;
    tree = await submitExisting();
    expect(textOf(React, panel(tree, "register"))).toContain(
      "An account with this email already exists.",
    );

    // The offer is about the submitted address, not about later typing.
    type(tree, "register-email", "changed@example.com");
    tree = render();
    (byId(tree, "password").props.ref as { current: unknown }).current = { focus: mockFocus };
    const [button] = signInInstead(tree);
    expect(textOf(React, button)).toBe("Sign in instead");
    (button.props.onClick as () => void)();
    tree = render();

    expect(activeTab(tree)).toBe("login");
    expect(byId(tree, "email").props.value).toBe("seller@example.com");
    expect(mockFocus).toHaveBeenCalledOnce();
    expect(replaceState).toHaveBeenCalledWith(null, "", "/login?next=%2Fdashboard%2Fnew");
    expect(replaceState.mock.calls.flat().join(" ")).not.toContain("example.com");
  });

  it("shows no button for any other sign-up error", async () => {
    open("/register");
    mockSignUp.mockResolvedValue({ error: "Password must be at least 6 characters." });

    await submitRegister(render());
    const tree = render();

    expect(textOf(React, panel(tree, "register"))).toContain(
      "Password must be at least 6 characters.",
    );
    expect(signInInstead(tree)).toHaveLength(0);
  });

  it.each([
    { error: "Password must be at least 6 characters." },
    { success: true, message: "Check your email to confirm your account!" },
  ])("drops the button once a retry answers differently (%o)", async (result) => {
    const tree = await submitExisting();
    mockSignUp.mockResolvedValue(result);

    await submitRegister(tree);
    const after = render();

    expect(signInInstead(after)).toHaveLength(0);
    expect(textOf(React, panel(after, "register"))).toContain(result.error ?? result.message);
  });
});

describe("AuthTabPanelsSkeleton", () => {
  it("reserves one more field block on the registration tab", () => {
    const fields = (tab: "register" | "login"): number =>
      findAll(
        React,
        expand(React, React.createElement(AuthTabPanelsSkeleton, { activeTab: tab })),
        (props, own) => own === "div" && String(props.className).split(" ").includes("h-8"),
      ).length;

    expect(fields("register")).toBe(3);
    expect(fields("login")).toBe(2);
  });
});
