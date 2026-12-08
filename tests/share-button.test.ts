import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";

const { mockCapture, mockException, mockToast } = vi.hoisted(() => ({
  mockCapture: vi.fn(),
  mockException: vi.fn(),
  mockToast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/lib/analytics/client", () => ({
  captureEvent: mockCapture,
  captureClientException: mockException,
}));
vi.mock("@/lib/toast", () => ({ toast: mockToast }));

import { ShareButton } from "@/app/(main)/browse/[id]/ShareButton";

const URL_TO_SHARE = "https://jgowns.com/browse/l1";
const SUMMARY = { listing_id: "l1", category: "bridal", price: 450 };

type ButtonProps = { onClick: () => Promise<void>; title: string; "aria-label": string };

function button(): ButtonProps {
  return ShareButton({ url: URL_TO_SHARE, title: "Ivory Gown", shareProperties: SUMMARY }).props as ButtonProps;
}

function stubNavigator(parts: { share?: unknown; writeText?: unknown }): void {
  vi.stubGlobal("navigator", { share: parts.share, clipboard: { writeText: parts.writeText } });
}

describe("ShareButton", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it("has a plain hover title and a label naming the gown", () => {
    expect(button().title).toBe("Share");
    expect(button()["aria-label"]).toBe("Share Ivory Gown");
  });

  it("opens the native menu with only the title and the clean link", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const writeText = vi.fn();
    stubNavigator({ share, writeText });
    await button().onClick();

    expect(share).toHaveBeenCalledExactlyOnceWith({ title: "Ivory Gown", url: URL_TO_SHARE });
    expect(writeText).not.toHaveBeenCalled();
    expect(mockCapture).toHaveBeenCalledExactlyOnceWith("listing_shared", { ...SUMMARY, method: "native" });
    expect(mockToast.success).not.toHaveBeenCalled();
  });

  it("copies the link when the browser has no share menu", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubNavigator({ writeText });
    await button().onClick();

    expect(writeText).toHaveBeenCalledExactlyOnceWith(URL_TO_SHARE);
    expect(mockToast.success).toHaveBeenCalledExactlyOnceWith("Link copied");
    expect(mockCapture).toHaveBeenCalledExactlyOnceWith("listing_shared", { ...SUMMARY, method: "copy" });
  });

  it("stays silent when the share menu is closed", async () => {
    const writeText = vi.fn();
    stubNavigator({ share: vi.fn().mockRejectedValue(new DOMException("x", "AbortError")), writeText });
    await button().onClick();

    expect(writeText).not.toHaveBeenCalled();
    expect(mockCapture).not.toHaveBeenCalled();
    expect(mockException).not.toHaveBeenCalled();
    expect(mockToast.error).not.toHaveBeenCalled();
  });

  it("offers a copy without reporting when the browser still holds an earlier share", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubNavigator({ share: vi.fn().mockRejectedValue(new DOMException("x", "InvalidStateError")), writeText });
    await button().onClick();

    expect(mockException).not.toHaveBeenCalled();
    expect(mockCapture).not.toHaveBeenCalled();
    const [message, options] = mockToast.error.mock.calls[0];
    expect(message).toBe("Couldn't open sharing");
    expect(options.action.label).toBe("Copy link");
  });

  it("reports any other share failure and offers a fresh tap to copy", async () => {
    const failure = new DOMException("x", "DataError");
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubNavigator({ share: vi.fn().mockRejectedValue(failure), writeText });
    await button().onClick();

    expect(mockException).toHaveBeenCalledExactlyOnceWith(failure, "browse.shareButton.share");
    expect(writeText).not.toHaveBeenCalled();
    expect(mockCapture).not.toHaveBeenCalled();

    const [message, options] = mockToast.error.mock.calls[0];
    expect(message).toBe("Couldn't open sharing");
    expect(options.action.label).toBe("Copy link");
    await options.action.onClick();
    expect(writeText).toHaveBeenCalledExactlyOnceWith(URL_TO_SHARE);
    expect(mockCapture).toHaveBeenCalledExactlyOnceWith("listing_shared", { ...SUMMARY, method: "copy" });
  });

  it("shows an error and counts nothing when copying fails", async () => {
    const failure = new Error("denied");
    stubNavigator({ writeText: vi.fn().mockRejectedValue(failure) });
    await button().onClick();

    expect(mockException).toHaveBeenCalledExactlyOnceWith(failure, "browse.shareButton.copy");
    expect(mockToast.error).toHaveBeenCalledExactlyOnceWith("Couldn't copy link");
    expect(mockCapture).not.toHaveBeenCalled();
  });
});
