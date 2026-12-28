"use client";

import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Laptop, Smartphone, Globe, LogOut } from "lucide-react";
import {
  getActiveSessions,
  revokeSession,
  revokeAllOtherSessions,
} from "@/actions/session-action";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { formatDistanceToNow } from "date-fns";
import { enUS, id as idLocale } from "date-fns/locale";
import { useTranslation } from "@/i18n/use-translation";

type SessionInfo = {
  id: string;
  device_id: string;
  device_name: string | null;
  browser: string | null;
  os: string | null;
  location: string | null;
  last_active_at: string;
};

export function ActiveSessionsSection() {
  const { dict, locale } = useTranslation();
  const dateLocale = locale === "en" ? enUS : idLocale;
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [currentDeviceId, setCurrentDeviceId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [isRevokingAll, setIsRevokingAll] = useState(false);

  useEffect(() => {
    let ignore = false;

    const load = async () => {
      const res = await getActiveSessions();
      if (!ignore) {
        if (res.success && res.data) {
          setSessions(res.data.sessions);
          setCurrentDeviceId(res.data.current_device_id);
        } else {
          toast.error(dict.settings.sessions.toasts.loadFailed);
        }
        setIsLoading(false);
      }
    };

    void load();

    return () => {
      ignore = true;
    };
  }, [dict.settings.sessions.toasts.loadFailed]);

  const handleRevoke = async (id: string) => {
    setRevokingId(id);
    const res = await revokeSession(id);
    if (res.success) {
      toast.success(res.message);
      setSessions((prev) => prev.filter((s) => s.id !== id));
    } else {
      toast.error(res.error || dict.settings.sessions.toasts.revokeFailed);
    }
    setRevokingId(null);
  };

  const handleRevokeAll = async () => {
    setIsRevokingAll(true);
    const res = await revokeAllOtherSessions();
    if (res.success) {
      toast.success(res.message);
      setSessions((prev) =>
        prev.filter((s) => s.device_id === currentDeviceId),
      );
    } else {
      toast.error(res.error || dict.settings.sessions.toasts.revokeAllFailed);
    }
    setIsRevokingAll(false);
  };

  const getDeviceIcon = (osName: string, deviceName: string) => {
    const lower = `${osName} ${deviceName}`.toLowerCase();
    if (
      lower.includes("ios") ||
      lower.includes("android") ||
      lower.includes("mobile")
    ) {
      return <Smartphone className="w-5 h-5" />;
    }
    return <Laptop className="w-5 h-5" />;
  };

  const currentSession = sessions.find((s) => s.device_id === currentDeviceId);
  const otherSessions = sessions.filter((s) => s.device_id !== currentDeviceId);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{dict.settings.sessions.title}</CardTitle>
        <CardDescription>
          {dict.settings.sessions.description}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {isLoading ? (
          <div className="flex justify-center py-4">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-4 text-muted-foreground text-sm">
            {dict.settings.sessions.empty}
          </div>
        ) : (
          <>
            {/* Current Device */}
            {currentSession && (
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-foreground">
                  {dict.settings.sessions.currentDeviceTitle}
                </h3>
                <div className="flex items-center justify-between gap-4 py-3 px-4 bg-surface-soft rounded-input border border-hairline border-l-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <Laptop className="w-5 h-5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground leading-tight truncate">
                        {currentSession.os || dict.settings.sessions.unknownOs} •{" "}
                        {currentSession.browser || dict.settings.sessions.unknownBrowser}
                      </p>
                      {currentSession.location && (
                        <p className="text-xs text-muted-foreground mt-0.5 truncate flex items-center gap-1">
                          <Globe className="w-3 h-3" />
                          {currentSession.location}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0 text-xs font-medium text-semantic-up bg-semantic-up/10 px-2.5 py-0.5 rounded-full">
                    {dict.settings.sessions.activeNow}
                  </div>
                </div>
              </div>
            )}

            {/* Other Sessions */}
            {otherSessions.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium text-foreground">
                    {dict.settings.sessions.otherDevicesTitle}
                  </h3>
                  {otherSessions.length > 0 && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 rounded-full bg-semantic-down/10 text-semantic-down hover:bg-semantic-down/20 text-sm px-3"
                        >
                          {dict.settings.sessions.terminateAllButton}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            {dict.settings.sessions.revokeAllTitle}
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            {dict.settings.sessions.revokeAllDesc}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>{dict.common.cancel}</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={handleRevokeAll}
                            className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                          >
                            {isRevokingAll ? (
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                              dict.settings.sessions.revokeAllConfirm
                            )}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
                <div className="space-y-2">
                  {otherSessions.map((session) => (
                    <div
                      key={session.id}
                      className="flex items-center justify-between gap-4 py-3 px-4 bg-surface-soft rounded-input border border-hairline"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-surface-strong flex items-center justify-center shrink-0">
                          {getDeviceIcon(
                            session.os || "",
                            session.device_name || "",
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium leading-tight truncate">
                            {session.os || dict.settings.sessions.unknownOs} •{" "}
                            {session.browser || dict.settings.sessions.unknownBrowser}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">
                            {dict.settings.sessions.lastActiveLabel}{" "}
                            {formatDistanceToNow(
                              new Date(session.last_active_at),
                              { addSuffix: true, locale: dateLocale },
                            )}
                          </p>
                        </div>
                      </div>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="shrink-0 h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            title={dict.settings.sessions.logoutSessionTooltip}
                          >
                            <LogOut className="w-4 h-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              {dict.settings.sessions.revokeTitle}
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              {dict.settings.sessions.revokeDesc}
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>{dict.common.cancel}</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleRevoke(session.id)}
                              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                            >
                              {revokingId === session.id ? (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              ) : (
                                dict.settings.sessions.revokeConfirm
                              )}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
