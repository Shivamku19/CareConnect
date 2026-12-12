"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

export async function verifyAdmin() {
  const { userId } = await auth();

  if (!userId) {
    return false;
  }

  try {
    const user = await db.user.findUnique({
      where: {
        clerkUserId: userId,
      },
    });

    return user?.role === "ADMIN";
  } catch (error) {
    console.error("Failed to verify admin:", error);
    return false;
  }
}

export async function getPendingDoctors() {
  const isAdmin = await verifyAdmin();
  if (!isAdmin) throw new Error("Unauthorized");

  try {
    const pendingDoctors = await db.user.findMany({
      where: {
        role: "DOCTOR",
        verificationStatus: "PENDING",
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return { doctors: pendingDoctors };
  } catch (error) {
    throw new Error("Failed to fetch pending doctors");
  }
}

export async function getVerifiedDoctors() {
  const isAdmin = await verifyAdmin();
  if (!isAdmin) throw new Error("Unauthorized");

  try {
    const verifiedDoctors = await db.user.findMany({
      where: {
        role: "DOCTOR",
        verificationStatus: "VERIFIED",
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    return { doctors: verifiedDoctors };
  } catch (error) {
    throw new Error("Failed to fetch verified doctors");
  }
}

export async function updateDoctorStatus(formData) {
  const isAdmin = await verifyAdmin();
  if (!isAdmin) throw new Error("Unauthorized");

  const doctorId = formData.get("doctorId");
  const status = formData.get("status");

  if (!doctorId || !["VERIFIED", "REJECTED"].includes(status)) {
    throw new Error("Invalid input");
  }

  try {
    await db.user.update({
      where: {
        id: doctorId,
      },
      data: {
        verificationStatus: status,
      },
    });

    revalidatePath("/admin");
    return { success: true };
  } catch (error) {
    console.error("Failed to update doctor status:", error);
    throw new Error(`Failed to update doctor status: ${error.message}`);
  }
}

export async function updateDoctorActiveStatus(formData) {
  const isAdmin = await verifyAdmin();
  if (!isAdmin) throw new Error("Unauthorized");

  const doctorId = formData.get("doctorId");
  const suspend = formData.get("suspend") === "true";

  if (!doctorId) {
    throw new Error("Doctor ID is required");
  }

  try {
    const status = suspend ? "PENDING" : "VERIFIED";

    await db.user.update({
      where: {
        id: doctorId,
      },
      data: {
        verificationStatus: status,
      },
    });

    revalidatePath("/admin");
    return { success: true };
  } catch (error) {
    throw new Error(`Failed to update doctor status: ${error.message}`);
  }
}

export async function getPendingPayouts() {
  const isAdmin = await verifyAdmin();
  if (!isAdmin) throw new Error("Unauthorized");

  try {
    const pendingPayouts = await db.payout.findMany({
      where: {
        status: "PROCESSING",
      },
      include: {
        doctor: {
          select: {
            id: true,
            name: true,
            email: true,
            specialty: true,
            credits: true,
            imageUrl: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return { payouts: pendingPayouts };
  } catch (error) {
    console.error("Failed to fetch pending payouts:", error);
    throw new Error("Failed to fetch pending payouts: " + error.message);
  }
}

export async function getProcessedPayouts() {
  const isAdmin = await verifyAdmin();
  if (!isAdmin) throw new Error("Unauthorized");

  try {
    const processedPayouts = await db.payout.findMany({
      where: {
        status: "PROCESSED",
      },
      include: {
        doctor: {
          select: {
            id: true,
            name: true,
            email: true,
            specialty: true,
            credits: true,
            imageUrl: true,
          },
        },
      },
      orderBy: {
        processedAt: "desc",
      },
    });

    return { payouts: processedPayouts };
  } catch (error) {
    console.error("Failed to fetch processed payouts:", error);
    throw new Error("Failed to fetch processed payouts: " + error.message);
  }
}

export async function approvePayout(formData) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return { success: false, error: "Unauthorized" };
    }

    const adminUser = await db.user.findUnique({
      where: {
        clerkUserId: userId,
      },
    });

    if (adminUser?.role !== "ADMIN") {
      return { success: false, error: "Unauthorized: Admin access required" };
    }

    const payoutId = formData.get("payoutId");
    if (!payoutId) {
      return { success: false, error: "Payout ID is required" };
    }

    const payout = await db.payout.findUnique({
      where: {
        id: payoutId,
      },
      include: {
        doctor: true,
      },
    });

    if (!payout) {
      return { success: false, error: "Payout request not found" };
    }

    if (payout.status === "PROCESSED") {
      return { success: false, error: "Payout has already been processed" };
    }

    if (!payout.doctor) {
      return { success: false, error: "Doctor not found for this payout" };
    }

    if (payout.credits <= 0) {
      return { success: false, error: "Invalid payout credit amount" };
    }

    if (payout.doctor.credits < payout.credits) {
      return {
        success: false,
        error: `Doctor currently has ${payout.doctor.credits} credits, but this payout requires ${payout.credits} credits`,
      };
    }

    const updatedPayout = await db.$transaction(async (tx) => {
      // 1. Atomically mark payout as PROCESSED if it is still PROCESSING
      const claimed = await tx.payout.updateMany({
        where: { id: payoutId, status: "PROCESSING" },
        data: {
          status: "PROCESSED",
          processedAt: new Date(),
          processedBy: adminUser.name || adminUser.email || adminUser.id,
        },
      });

      if (claimed.count === 0) {
        throw new Error("Payout has already been processed");
      }

      // 2. Atomically deduct credits only if doctor still has enough credits
      const deducted = await tx.user.updateMany({
        where: {
          id: payout.doctorId,
          credits: {
            gte: payout.credits,
          },
        },
        data: {
          credits: {
            decrement: payout.credits,
          },
        },
      });

      if (deducted.count === 0) {
        throw new Error(
          `Doctor currently has insufficient credits for this ${payout.credits}-credit payout`
        );
      }

      // 3. Record credit transaction for audit trail
      await tx.creditTransaction.create({
        data: {
          userId: payout.doctorId,
          amount: -payout.credits,
          type: "ADMIN_ADJUSTMENT",
        },
      });

      return tx.payout.findUnique({
        where: { id: payoutId },
      });
    });

    revalidatePath("/admin");
    revalidatePath("/doctor");
    return { success: true, payout: updatedPayout };
  } catch (error) {
    console.error("Failed to approve payout:", error);
    return {
      success: false,
      error: error?.message || "Failed to approve payout",
    };
  }
}