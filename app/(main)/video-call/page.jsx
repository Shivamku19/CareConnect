import React from "react";
import VideoCall from "./_components/video-call";
import { getCurrentUser } from "@/actions/onboarding";

const VideoCallPage = async ({ searchParams }) => {
  const { sessionId, token } = await searchParams;
  const user = await getCurrentUser();
  const returnPath = user?.role === "DOCTOR" ? "/doctor" : "/appointments";

  return (
    <VideoCall
      sessionId={sessionId}
      token={token}
      returnPath={returnPath}
    />
  );
};

export default VideoCallPage;
