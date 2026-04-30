import { httpsCallable } from "firebase/functions";
import { firebaseFunctions } from "./firebase";
import type {
  CreateUserAccountInput,
  CreateUserAccountOutput,
  DeleteUserAccountInput,
  ExtendSubscriptionInput,
  ManageFamilyMemberInput,
  UpdateAccountInput,
} from "@/types";

function call<I, O>(name: string) {
  return async (input: I): Promise<O> => {
    const fn = httpsCallable<I, O>(firebaseFunctions(), name);
    const res = await fn(input);
    return res.data;
  };
}

export const callCreateUserAccount = call<CreateUserAccountInput, CreateUserAccountOutput>(
  "createUserAccount",
);

export const callDeleteUserAccount = call<DeleteUserAccountInput, { ok: true }>(
  "deleteUserAccount",
);

export const callUpdateAccount = call<UpdateAccountInput, { ok: true }>(
  "updateAccount",
);

export const callExtendSubscription = call<ExtendSubscriptionInput, { ok: true }>(
  "extendSubscription",
);

export const callManageFamilyMember = call<ManageFamilyMemberInput, { ok: true; memberId?: string }>(
  "manageFamilyMember",
);
