import { describe, expect, it } from "vitest";
import {
  addSeatSchema,
  moveSeatSchema,
  suggestSeatCode,
  updateSeatSchema,
} from "@/lib/validators/workspaces";
import { nextEmployeeCode } from "@/server/users";

describe("seat codes", () => {
  it("come from the client name and never repeat", () => {
    expect(suggestSeatCode("Northwind Traders", [])).toBe("NOR-01");
    expect(suggestSeatCode("Northwind Traders", ["NOR-01"])).toBe("NOR-02");
    expect(suggestSeatCode("Northwind Traders", ["NOR-02"])).toBe("NOR-03");
    expect(suggestSeatCode("3M", [])).toBe("3MX-01");
    expect(suggestSeatCode("हेम", [])).toBe("XXX-01");
  });
  it("are normalised and validated", () => {
    const base = { id: "seat1", title: "", contractType: "CONTRACT" };
    expect(updateSeatSchema.parse({ ...base, code: " abc-9 " }).code).toBe("ABC-9");
    expect(updateSeatSchema.safeParse({ ...base, code: "a b" }).success).toBe(false);
  });
  it("client logins are numbered apart from employees", () => {
    expect(nextEmployeeCode(["GRV-007", "CLT-002"], "CLT")).toBe("CLT-003");
    expect(nextEmployeeCode(["GRV-007", "CLT-002"])).toBe("GRV-008");
  });
});

describe("adding people", () => {
  const base = { workspaceId: "w1", code: "ABC-01", contractType: "FULL_TIME" };
  it("asks for what each choice needs", () => {
    const fails = (v: object) => !addSeatSchema.safeParse({ ...base, ...v }).success;
    expect(fails({ person: "vacant" })).toBe(false);
    expect(fails({ person: "existing" })).toBe(true);
    expect(fails({ person: "existing", userId: "u1" })).toBe(false);
    expect(fails({ person: "new", name: "Asha" })).toBe(true);
    expect(fails({ person: "new", name: "Asha", email: "asha@example.com" })).toBe(false);
  });
  it("a shift needs a vacant seat or a new code", () => {
    const move = { fromSeatId: "s1", workspaceId: "w2" };
    expect(moveSeatSchema.safeParse(move).success).toBe(false);
    expect(moveSeatSchema.safeParse({ ...move, toSeatId: "s2" }).success).toBe(true);
    expect(moveSeatSchema.safeParse({ ...move, code: "XYZ-01" }).success).toBe(true);
  });
});
