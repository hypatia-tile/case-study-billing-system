"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { signIn } from "@/application/authService";
import { deactivateCustomer, registerCustomer, updateCustomer } from "@/application/customerService";
import { createContract, reviseContractAmount, terminateContract } from "@/application/contractService";
import { cancelCharge, confirmCharges, generateCharges, modifyCharge } from "@/application/billingService";
import { applyCollectionResult, submitCollection } from "@/application/collectionService";
import { toUserMessage } from "@/application/errors";
import { currentActor } from "./session";
import { createSessionCookie, sessionCookieName } from "@/infrastructure/auth/session";
import { getAppContext } from "@/infrastructure/runtime";
import { newId } from "@/infrastructure/ids";

export type ActionState = { error?: string; message?: string };

async function actorOrThrow() {
  const actor = await currentActor();
  if (!actor) {
    redirect("/login");
  }
  return actor;
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const actor = await signIn(
      getAppContext(),
      String(formData.get("username") ?? ""),
      String(formData.get("password") ?? ""),
    );
    const cookie = createSessionCookie(actor);
    const jar = await cookies();
    jar.set(cookie.name, cookie.value, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: cookie.maxAge,
    });
  } catch (error) {
    return { error: toUserMessage(error) };
  }
  redirect("/");
}

export async function logoutAction(): Promise<void> {
  const jar = await cookies();
  jar.delete(sessionCookieName());
  redirect("/login");
}

export async function registerCustomerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const actor = await actorOrThrow();
    registerCustomer(getAppContext(), actor, {
      reference: String(formData.get("reference") ?? ""),
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
    });
    revalidatePath("/customers");
    return { message: "Customer registered." };
  } catch (error) {
    return { error: toUserMessage(error) };
  }
}

export async function updateCustomerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const actor = await actorOrThrow();
    updateCustomer(getAppContext(), actor, {
      id: String(formData.get("id") ?? ""),
      reference: String(formData.get("reference") ?? ""),
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
    });
    revalidatePath("/customers");
    return { message: "Customer updated." };
  } catch (error) {
    return { error: toUserMessage(error) };
  }
}

export async function deactivateCustomerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const actor = await actorOrThrow();
    if (formData.get("confirm") !== "yes") {
      return { error: "Confirm deactivation before continuing." };
    }
    deactivateCustomer(getAppContext(), actor, String(formData.get("id") ?? ""));
    revalidatePath("/customers");
    return { message: "Customer deactivated. Historical records were preserved." };
  } catch (error) {
    return { error: toUserMessage(error) };
  }
}

export async function createContractAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const actor = await actorOrThrow();
    createContract(getAppContext(), actor, {
      customerId: String(formData.get("customerId") ?? ""),
      serviceName: String(formData.get("serviceName") ?? ""),
      amountYen: String(formData.get("amountYen") ?? ""),
      startDate: String(formData.get("startDate") ?? ""),
      endDate: String(formData.get("endDate") ?? ""),
    });
    revalidatePath("/contracts");
    return { message: "Contract created." };
  } catch (error) {
    return { error: toUserMessage(error) };
  }
}

export async function reviseAmountAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const actor = await actorOrThrow();
    reviseContractAmount(getAppContext(), actor, {
      contractId: String(formData.get("contractId") ?? ""),
      amountYen: String(formData.get("amountYen") ?? ""),
      effectiveFrom: String(formData.get("effectiveFrom") ?? ""),
    });
    revalidatePath("/contracts");
    return { message: "Recurring amount revised. Existing charges were not rewritten." };
  } catch (error) {
    return { error: toUserMessage(error) };
  }
}

export async function terminateContractAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const actor = await actorOrThrow();
    if (formData.get("confirm") !== "yes") {
      return { error: "Confirm termination before continuing." };
    }
    terminateContract(getAppContext(), actor, {
      contractId: String(formData.get("contractId") ?? ""),
      endDate: String(formData.get("endDate") ?? ""),
    });
    revalidatePath("/contracts");
    return { message: "Contract terminated." };
  } catch (error) {
    return { error: toUserMessage(error) };
  }
}

export async function generateChargesAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const actor = await actorOrThrow();
    const result = generateCharges(getAppContext(), actor, String(formData.get("period") ?? ""));
    revalidatePath("/billing");
    return {
      message: `Created ${result.created} charge(s). Skipped ${result.skipped} already billed contract(s).`,
    };
  } catch (error) {
    return { error: toUserMessage(error) };
  }
}

export async function modifyChargeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const actor = await actorOrThrow();
    modifyCharge(getAppContext(), actor, {
      chargeId: String(formData.get("chargeId") ?? ""),
      amountYen: String(formData.get("amountYen") ?? ""),
      description: String(formData.get("description") ?? ""),
    });
    revalidatePath("/charges");
    return { message: "Unconfirmed charge updated." };
  } catch (error) {
    return { error: toUserMessage(error) };
  }
}

export async function cancelChargeAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const actor = await actorOrThrow();
    if (formData.get("confirm") !== "yes") {
      return { error: "Confirm cancellation before continuing." };
    }
    cancelCharge(getAppContext(), actor, String(formData.get("chargeId") ?? ""));
    revalidatePath("/charges");
    return { message: "Charge cancelled." };
  } catch (error) {
    return { error: toUserMessage(error) };
  }
}

export async function confirmChargesAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const actor = await actorOrThrow();
    if (formData.get("confirm") !== "yes") {
      return { error: "Confirm that the selected amounts have been reviewed." };
    }
    const chargeIds = formData.getAll("chargeId").map(String);
    confirmCharges(getAppContext(), actor, chargeIds);
    revalidatePath("/billing");
    revalidatePath("/charges");
    return { message: "Selected charges confirmed." };
  } catch (error) {
    return { error: toUserMessage(error) };
  }
}

export async function submitCollectionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const actor = await actorOrThrow();
    if (formData.get("confirm") !== "yes") {
      return { error: "Confirm collection submission before continuing." };
    }
    await submitCollection(getAppContext(), actor, String(formData.get("chargeId") ?? ""));
    revalidatePath("/collections");
    revalidatePath("/charges");
    return { message: "Collection request submitted to the simulated processor." };
  } catch (error) {
    return { error: toUserMessage(error) };
  }
}

export async function deliverResultAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await actorOrThrow();
    const outcome = String(formData.get("outcome") ?? "") === "FAILURE" ? "FAILURE" : "SUCCESS";
    const repeat = formData.get("repeat") === "yes";
    const existingId = String(formData.get("processorResultId") ?? "");
    applyCollectionResult(getAppContext(), {
      requestId: String(formData.get("requestId") ?? ""),
      processorResultId: repeat && existingId ? existingId : existingId || newId(),
      outcome,
      failureReason: String(formData.get("failureReason") ?? ""),
    });
    revalidatePath("/simulator");
    revalidatePath("/collections");
    return { message: repeat ? "Result delivery repeated." : "Collection result recorded." };
  } catch (error) {
    return { error: toUserMessage(error) };
  }
}
