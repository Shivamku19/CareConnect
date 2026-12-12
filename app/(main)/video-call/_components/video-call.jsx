"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import Script from "next/script";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Loader2, User, Video, VideoOff, Mic, MicOff, PhoneOff } from "lucide-react";

const VideoCall = ({ sessionId, token, returnPath = "/appointments" }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [hasRemoteStream, setHasRemoteStream] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isPublisherReady, setIsPublisherReady] = useState(false);

  const sessionRef = useRef(null);
  const publisherRef = useRef(null);
  const publisherContainerRef = useRef(null);
  const subscriberContainerRef = useRef(null);
  const initializedRef = useRef(false);

  const router = useRouter();
  const appId = process.env.NEXT_PUBLIC_VONAGE_APPLICATION_ID;

  const cleanupSession = useCallback(() => {
    if (publisherRef.current) {
      try {
        publisherRef.current.destroy();
      } catch {
        // Ignore cleanup errors if publisher was already destroyed
      }
      publisherRef.current = null;
    }

    if (sessionRef.current) {
      try {
        sessionRef.current.off();
        sessionRef.current.disconnect();
      } catch {
        // Ignore cleanup errors if session was already disconnected
      }
      sessionRef.current = null;
    }

    initializedRef.current = false;
  }, []);

  useEffect(() => {
    if (!scriptLoaded || !appId || !sessionId || !token) return;
    if (!window.OT || initializedRef.current) return;
    if (!publisherContainerRef.current || !subscriberContainerRef.current) return;

    initializedRef.current = true;
    let isCancelled = false;

    const startSession = async () => {
      try {
        const session = window.OT.initSession(appId, sessionId);
        sessionRef.current = session;

        session.on("streamCreated", (event) => {
          if (isCancelled || !subscriberContainerRef.current) return;

          session.subscribe(
            event.stream,
            subscriberContainerRef.current,
            {
              insertMode: "append",
              width: "100%",
              height: "100%",
            },
            (error) => {
              if (error) {
                console.error("Subscriber error:", error);
                toast.error("Error connecting to other participant's stream");
              } else if (!isCancelled) {
                setHasRemoteStream(true);
              }
            },
          );
        });

        session.on("streamDestroyed", () => {
          if (!isCancelled) {
            setHasRemoteStream(false);
          }
        });

        session.on("sessionDisconnected", () => {
          if (!isCancelled) {
            setIsConnected(false);
            setHasRemoteStream(false);
          }
        });

        const publisherReadyPromise = new Promise((resolve) => {
          const publisher = window.OT.initPublisher(
            publisherContainerRef.current,
            {
              insertMode: "append",
              width: "100%",
              height: "100%",
              publishAudio: true,
              publishVideo: true,
            },
            (error) => {
              if (isCancelled) {
                try {
                  publisher.destroy();
                } catch {}
                resolve(null);
                return;
              }

              if (error) {
                console.error("Publisher error:", error);
                toast.error(
                  "Could not access camera/microphone. Check browser permissions.",
                );
                try {
                  publisher.destroy();
                } catch {}
                publisherRef.current = null;
                setIsPublisherReady(false);
                resolve(null);
              } else {
                publisherRef.current = publisher;
                setIsPublisherReady(true);
                resolve(publisher);
              }
            },
          );
        });

        session.connect(token, async (error) => {
          if (isCancelled) return;

          if (error) {
            console.error("Session connect error:", error);
            toast.error(error.message || "Error connecting to video session");
            setIsConnected(false);
            setIsLoading(false);
            return;
          }

          setIsConnected(true);
          setIsLoading(false);

          const readyPublisher = await publisherReadyPromise;
          if (isCancelled || !readyPublisher || !sessionRef.current) return;

          sessionRef.current.publish(readyPublisher, (publishError) => {
            if (publishError) {
              console.error("Error publishing stream:", publishError);
              if (publishError.name !== "OT_USER_MEDIA_ACCESS_DENIED") {
                toast.error("Error publishing your stream");
              }
            }
          });
        });
      } catch (error) {
        console.error("Failed to initialize video call:", error);
        toast.error("Failed to initialize video call");
        queueMicrotask(() => {
          if (!isCancelled) setIsLoading(false);
        });
        cleanupSession();
      }
    };

    startSession();

    return () => {
      isCancelled = true;
      cleanupSession();
    };
  }, [scriptLoaded, appId, sessionId, token, cleanupSession]);

  const handleScriptLoad = () => {
    if (!window.OT) {
      toast.error("Failed to load Vonage Video API");
      setIsLoading(false);
      return;
    }
    setScriptLoaded(true);
  };

  const toggleVideo = () => {
    if (publisherRef.current) {
      const next = !isVideoEnabled;
      publisherRef.current.publishVideo(next);
      setIsVideoEnabled(next);
    }
  };

  const toggleAudio = () => {
    if (publisherRef.current) {
      const next = !isAudioEnabled;
      publisherRef.current.publishAudio(next);
      setIsAudioEnabled(next);
    }
  };

  const endCall = () => {
    cleanupSession();
    router.push(returnPath);
  };

  if (!sessionId || !token || !appId) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">
          Invalid Video Call
        </h1>

        <p className="text-muted-foreground mb-6">
          Missing required parameters for the video call.
        </p>

        <Button
          onClick={() => router.push(returnPath)}
          className="bg-teal-600 hover:bg-teal-700"
        >
          Back to Appointments
        </Button>
      </div>
    );
  }

  return (
    <>
      <Script
        src="https://unpkg.com/@vonage/client-sdk-video@latest/dist/js/opentok.js"
        strategy="afterInteractive"
        onReady={handleScriptLoad}
        onError={() => {
          toast.error("Failed to load video call script");
          setIsLoading(false);
        }}
      />

      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
            Video Consultation
          </h1>

          <p className="text-muted-foreground">
            {isConnected
              ? "Connected"
              : isLoading
                ? "Connecting..."
                : "Connection failed"}
          </p>
        </div>

        {isLoading && !scriptLoaded && (
          <div className="flex flex-col items-center justify-center py-8">
            <Loader2 className="h-12 w-12 text-teal-600 dark:text-teal-400 animate-spin mb-4" />
            <p className="text-slate-900 dark:text-white text-lg">
              Loading video call components...
            </p>
          </div>
        )}

        <div className={isLoading && !scriptLoaded ? "hidden" : "space-y-6"}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Local Video */}
            <div className="border border-teal-200 dark:border-teal-900/20 rounded-lg overflow-hidden">
              <div className="bg-teal-50 dark:bg-teal-900/10 px-3 py-2 text-teal-700 dark:text-teal-400 text-sm font-medium">
                You
              </div>

              <div className="relative w-full h-[300px] md:h-[400px] bg-muted/30">
                {/* Keep container empty so React and OpenTok never mutate the same nodes */}
                <div
                  ref={publisherContainerRef}
                  id="publisher"
                  className="w-full h-full"
                />
                {!isPublisherReady && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="bg-muted/40 dark:bg-muted/20 rounded-full p-8">
                      <User className="h-12 w-12 text-teal-600 dark:text-teal-400" />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Remote Video */}
            <div className="border border-teal-200 dark:border-teal-900/20 rounded-lg overflow-hidden">
              <div className="bg-teal-50 dark:bg-teal-900/10 px-3 py-2 text-teal-700 dark:text-teal-400 text-sm font-medium">
                Other Participant
              </div>

              <div className="relative w-full h-[300px] md:h-[400px] bg-muted/30">
                {/* Keep container empty so React and OpenTok never mutate the same nodes */}
                <div
                  ref={subscriberContainerRef}
                  id="subscriber"
                  className="w-full h-full"
                />
                {!hasRemoteStream && (
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2">
                    <div className="bg-muted/40 dark:bg-muted/20 rounded-full p-8">
                      <User className="h-12 w-12 text-teal-600 dark:text-teal-400" />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {isConnected
                        ? "Waiting for other participant to join..."
                        : "Connecting..."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Video call control buttons */}
          <div className="flex justify-center space-x-4">
            <Button
              variant="outline"
              size="lg"
              onClick={toggleVideo}
              className={`rounded-full p-4 h-14 w-14 ${
                isVideoEnabled
                  ? "border-teal-200 dark:border-teal-900/30"
                  : "bg-red-50 border-red-200 text-red-600 dark:bg-red-900/20 dark:border-red-900/30 dark:text-red-400"
              }`}
              disabled={!isPublisherReady}
            >
              {isVideoEnabled ? <Video /> : <VideoOff />}
            </Button>

            <Button
              variant="outline"
              size="lg"
              onClick={toggleAudio}
              className={`rounded-full p-4 h-14 w-14 ${
                isAudioEnabled
                  ? "border-teal-200 dark:border-teal-900/30"
                  : "bg-red-50 border-red-200 text-red-600 dark:bg-red-900/20 dark:border-red-900/30 dark:text-red-400"
              }`}
              disabled={!isPublisherReady}
            >
              {isAudioEnabled ? <Mic /> : <MicOff />}
            </Button>

            <Button
              variant="destructive"
              size="lg"
              onClick={endCall}
              className="rounded-full p-4 h-14 w-14 bg-red-600 hover:bg-red-700"
            >
              <PhoneOff />
            </Button>
          </div>

          <div className="text-center">
            <p className="text-muted-foreground text-sm">
              {isVideoEnabled ? "Camera on" : "Camera off"} •{" "}
              {isAudioEnabled ? "Microphone on" : "Microphone off"}
            </p>

            <p className="text-muted-foreground text-sm mt-1">
              When you&apos;re finished with your consultation, click the red
              button to end the call
            </p>
          </div>
        </div>
      </div>
    </>
  );
};

export default VideoCall;
