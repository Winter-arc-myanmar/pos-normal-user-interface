import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SpaRoom, SpaSession } from "@/core/domain/entities/Spa";
import { SpaRoomTile } from "../SpaRoomTile";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { exists: () => false } }),
}));

const tile = (
  room: SpaRoom,
  onReady = vi.fn(),
  kind: "spa" | "ktv" = "ktv"
) => {
  render(
    <SpaRoomTile
      kind={kind}
      room={room}
      nowMs={Date.now()}
      onSelect={vi.fn()}
      onReady={onReady}
      onManage={vi.fn()}
    />
  );
  return onReady;
};

const occupiedRoom = () =>
  new SpaRoom({
    id: "r1",
    roomNumber: "106",
    status: "OCCUPIED",
    sessions: [
      new SpaSession({
        id: "s1",
        roomId: "r1",
        sessionState: "OPEN",
        openedAt: new Date().toISOString(),
        guestCount: 1,
        plannedMinutes: 60,
      }),
    ],
  });

describe("SpaRoomTile", () => {
  it("lets a room shown in use with nobody in it be marked ready", () => {
    const onReady = tile(new SpaRoom({ id: "r1", roomNumber: "101", status: "OCCUPIED", sessions: [] }));

    fireEvent.click(screen.getByRole("button", { name: "spa.markReady" }));

    expect(onReady).toHaveBeenCalled();
  });

  it("does not offer it while a party is in the room", () => {
    tile(occupiedRoom());

    expect(screen.queryByRole("button", { name: "spa.markReady" })).toBeNull();
  });

  it.each(["spa", "ktv"] as const)(
    "highlights a %s room in use with a green border",
    (kind) => {
      tile(occupiedRoom(), vi.fn(), kind);

      expect(screen.getByText("106").closest("article")).toHaveClass(
        "border-emerald-500"
      );
    }
  );

  it("keeps a free room without the green border", () => {
    tile(new SpaRoom({ id: "r1", roomNumber: "101", status: "AVAILABLE", sessions: [] }));

    expect(screen.getByText("101").closest("article")).not.toHaveClass(
      "border-emerald-500"
    );
  });
});
