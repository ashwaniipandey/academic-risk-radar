import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import React, { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { CreateUserDialog } from "../create-user-dialog";
import { EditUserDialog } from "../edit-user-dialog";
import { createUserAction, resetPasswordAction } from "../actions";

vi.mock("../actions", () => ({
  createUserAction: vi.fn(),
  editUserAction: vi.fn(),
  resetPasswordAction: vi.fn(),
  toggleUserActiveAction: vi.fn(),
}));

describe("User Dialogs reset on close", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    vi.clearAllMocks();
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    document.body.innerHTML = "";
  });

  it("CreateUserDialog resets temporary password and form state when closed with Done and re-opened", async () => {
    vi.mocked(createUserAction).mockResolvedValue({
      ok: true,
      data: { tempPassword: "SECRET-TEMP-PASS-123" },
    });

    await act(async () => {
      root.render(<CreateUserDialog mentors={[]} />);
    });

    // 1. Open the dialog
    const openBtn = Array.from(document.querySelectorAll("button")).find(
      (b) => b.textContent?.includes("Create User")
    );
    expect(openBtn).toBeDefined();

    await act(async () => {
      openBtn?.click();
    });

    // Form should be visible
    expect(document.body.textContent).toContain("Full Name");
    expect(document.body.textContent).toContain("Email");

    // 2. Submit the form to trigger success state
    const form = document.querySelector("form");
    expect(form).toBeDefined();

    await act(async () => {
      form?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });

    // Temporary password success screen should be visible
    expect(document.body.textContent).toContain("SECRET-TEMP-PASS-123");
    expect(document.body.textContent).toContain("User created successfully.");

    // 3. Close the dialog using "Done"
    const doneBtn = Array.from(document.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Done"
    );
    expect(doneBtn).toBeDefined();

    await act(async () => {
      doneBtn?.click();
    });

    // Dialog should be closed; password cleared
    expect(document.body.textContent).not.toContain("SECRET-TEMP-PASS-123");

    // 4. Re-open "Create user"
    await act(async () => {
      openBtn?.click();
    });

    // Must show the fresh empty form, NOT the previous temporary password screen
    expect(document.body.textContent).not.toContain("SECRET-TEMP-PASS-123");
    expect(document.body.textContent).not.toContain("User created successfully.");
    expect(document.body.textContent).toContain("Full Name");
    expect(document.body.textContent).toContain("Email");
  });

  it("EditUserDialog clears temporary password when closed after reset-password", async () => {
    vi.mocked(resetPasswordAction).mockResolvedValue({
      ok: true,
      data: { tempPassword: "RESET-PASSWORD-789" },
    });

    const onClose = vi.fn();

    await act(async () => {
      root.render(
        <EditUserDialog
          user={{
            id: "user-1",
            name: "John Doe",
            email: "john@uni.edu",
            role: "STUDENT",
            active: true,
            department: "CSE",
            source: "DEMO",
            mentor: null,
          }}
          mentors={[]}
          currentAdminId="admin-1"
          open={true}
          onClose={onClose}
        />
      );
    });

    // Find and click "Reset Password"
    const resetBtn = Array.from(document.querySelectorAll("button")).find(
      (b) => b.textContent?.includes("Reset Password")
    );
    expect(resetBtn).toBeDefined();

    await act(async () => {
      resetBtn?.click();
    });

    // Password reset popup should show the temp password
    expect(document.body.textContent).toContain("RESET-PASSWORD-789");

    // Click "Done"
    const doneBtn = Array.from(document.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Done"
    );
    expect(doneBtn).toBeDefined();

    await act(async () => {
      doneBtn?.click();
    });

    expect(onClose).toHaveBeenCalled();
  });
});
