import { useMemo, useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { studentSupabase as supabase } from '@/services/supabase/studentClient';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/useToast';
import { Trophy, User, Download, Calendar, MapPin, UserCheck, Award, Clock, Swords } from 'lucide-react';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { SmartImage } from '@/components/ui/smart-image';
import { downloadCertificateFile } from '@/utils/certificateDownload';

interface Competition {
  id: string;
  name: string;
  date: string;
  end_date?: string;
  location_text?: string;
  max_participants?: number;
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  description?: string;
  image_url?: string;
}

interface Registration {
  competition_id: string;
  status: string;
}

interface Certificate {
  id: string;
  certificate_url: string;
  uploaded_at: string;
  competitions: { name: string };
}

export default function StudentCompetitions({studentId}:{studentId:string}){
 const queryClient=useQueryClient();
 const [openMapIds,setOpenMapIds]=useState<string[]>([]);
   const toggleMap = useCallback((competitionId: string) => {
    setOpenMapIds((prev) =>
      prev.includes(competitionId)
        ? prev.filter((id) => id !== competitionId)
        : [...prev, competitionId]
    );
  }, []);
  const { data: competitions = [], isLoading: compLoading, isError:competitionsFailed } = useQuery<
    Competition[]
  >({
    queryKey: ['student-competitions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('competitions')
        .select('id,name,date,end_date,location_text,max_participants,status,description,image_url')
        .order('date', { ascending: false });
      if (error) throw error;
      return (data || []) as Competition[];
    },
    enabled: !!studentId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
    refetchOnWindowFocus: true,
  });

  const { data: myRegistrations = [], isLoading: registrationsLoading, isError:registrationsFailed } = useQuery<Registration[]>({
    queryKey: ['my-registrations', studentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('competition_registrations')
        .select('competition_id, status')
        .eq('student_id', studentId!);
      if (error) throw error;
      return data || [];
    },
    enabled: !!studentId,
    staleTime: 1000 * 60 * 5,
  });

  const { data: myCertificates = [], isError:certificatesFailed } = useQuery<Certificate[]>({
    queryKey: ['my-certificates', studentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('competition_certificates')
        .select('id,certificate_url,uploaded_at,competitions(name)')
        .eq('student_id', studentId!);
      if (error) throw error;
      return data || [];
    },
    enabled: !!studentId,
    staleTime: 1000 * 60 * 10,
  });

  const registerMutation = useMutation({
    mutationFn: async (competitionId: string) => {
      const { error } = await supabase
        .from('competition_registrations')
        .insert({
          competition_id: competitionId,
          student_id: studentId!,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-registrations'] });
      toast.success('Registered successfully!');
    },
    onError: () => {void queryClient.invalidateQueries({queryKey:['my-registrations']});toast.error('Could not confirm registration. Check your registration status before retrying.');},
  });

  // --- Memoized Derived Data ---
  const registeredCompIds = useMemo(() => {
    return new Set(myRegistrations.map((r) => r.competition_id));
  }, [myRegistrations]);

  const today = format(new Date(),'yyyy-MM-dd');
  const upcomingComps = useMemo(() => {
    return competitions.filter(
      (c) => (c.status === 'upcoming' || c.status === 'ongoing') && (c.end_date || c.date).slice(0,10) >= today
    ).sort((a,b)=>a.date.localeCompare(b.date));
  }, [competitions,today]);

  const pastComps = useMemo(() => {
    return competitions.filter((c) => c.status === 'completed' || (c.status!=='cancelled' && (c.end_date||c.date).slice(0,10)<today));
  }, [competitions,today]);


 if (competitionsFailed || registrationsFailed || certificatesFailed) return <p role="alert">Unable to load competitions. Refresh to try again.</p>;
 return <div className="space-y-6">            {/* Certificates Section */}
            {myCertificates.length > 0 && (
              <Card className="border-border/60 shadow-sm overflow-hidden">
                <CardHeader className="bg-muted/30 pb-4 border-b border-border/40">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Award className="w-5 h-5 text-yellow-500" /> My
                    Certificates
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 grid gap-3">
                  {myCertificates.map((cert) => (
                    <div
                      key={cert.id}
                      className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-border/50 bg-background hover:border-primary/30 hover:shadow-sm transition-all"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {cert.competitions?.name || 'Competition'}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Issued:{' '}
                          {format(new Date(cert.uploaded_at), 'MMM d, yyyy')}
                        </p>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        aria-label="Download certificate" className="gap-2 shrink-0 font-medium"
                        onClick={async () => {
                          try {
                            await downloadCertificateFile({
                              client:supabase, certificateUrl: cert.certificate_url,
                              fileName: `${cert.competitions?.name || 'competition'}-certificate.pdf`,
                            });
                          } catch {
                            toast.error('Unable to download certificate.');
                          }
                        }}
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Download</span>
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Upcoming Competitions Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Swords className="w-5 h-5 text-primary" /> Upcoming
                Competitions
              </h3>

              {compLoading ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[0, 1, 2].map((index) => (
                    <Card
                      key={index}
                      className="border-border/60 overflow-hidden"
                    >
                      <Skeleton className="h-40 w-full rounded-none" />
                      <CardContent className="space-y-3 p-5">
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-9 w-full rounded-lg" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : upcomingComps.length === 0 ? (
                <Card className="border-dashed border-border/60 bg-transparent">
                  <CardContent className="py-12 text-center">
                    <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-3">
                      <Trophy className="w-6 h-6 text-muted-foreground/50" />
                    </div>
                    <p className="text-sm font-medium text-foreground">
                      No upcoming competitions
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Check back later for new events.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {upcomingComps.map((c) => {
                    const isRegistered = registeredCompIds.has(c.id);
                    return (
                      <Card
                        key={c.id}
                        className="border-border/60 shadow-sm overflow-hidden flex flex-col transition-all hover:shadow-md hover:border-border"
                      >
                        {c.image_url && (
                          <div className="h-40 overflow-hidden relative">
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent z-10" />
                            <SmartImage
                              src={c.image_url}
                              alt={c.name}
                              telemetryContext="student-competition-card"
                              srcSetWidths={[400, 800, 1200]}
                              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                              wrapperClassName="h-full w-full"
                              imgClassName="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                            />
                            <Badge
                              className={`absolute bottom-3 left-3 z-20 text-[10px] font-semibold tracking-wider uppercase border-none ${
                                c.status === 'ongoing'
                                  ? 'bg-emerald-600 text-primary-foreground'
                                  : 'bg-primary text-primary-foreground'
                              }`}
                            >
                              {c.status === 'ongoing' ? 'Live Now' : 'Upcoming'}
                            </Badge>
                          </div>
                        )}
                        <CardContent className="p-5 space-y-4 flex-1 flex flex-col">
                          <div className="flex-1 space-y-2.5">
                            {!c.image_url && (
                              <Badge
                                variant="outline"
                                className={`w-fit text-[10px] font-semibold tracking-wider uppercase ${
                                  c.status === 'ongoing'
                                    ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30'
                                    : 'bg-primary/10 text-primary border-primary/30'
                                }`}
                              >
                                {c.status === 'ongoing'
                                  ? 'Live Now'
                                  : 'Upcoming'}
                              </Badge>
                            )}
                            <h4 className="font-bold text-base leading-tight text-foreground line-clamp-2">
                              {c.name}
                            </h4>

                            <div className="grid gap-2 mt-2">
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Calendar className="w-4 h-4 text-muted-foreground/70 shrink-0" />
                                <span className="truncate">
                                  {format(new Date(c.date), 'MMM d, yyyy')}
                                  {c.end_date &&
                                    ` – ${format(new Date(c.end_date), 'MMM d')}`}
                                </span>
                              </div>
                              {c.location_text && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <MapPin className="w-4 h-4 text-muted-foreground/70 shrink-0" />
                                  <span className="truncate">
                                    {c.location_text}
                                  </span>
                                </div>
                              )}
                              {c.max_participants && (
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <User className="w-4 h-4 text-muted-foreground/70 shrink-0" />
                                  <span>
                                    Max {c.max_participants} Participants
                                  </span>
                                </div>
                              )}
                            </div>

                            {c.description && (
                              <p className="text-sm text-muted-foreground line-clamp-2 pt-2 border-t border-border/40 mt-3">
                                {c.description}
                              </p>
                            )}
                          </div>

                          {c.location_text && (
                            <div className="mt-2 space-y-2">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 w-full justify-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
                                onClick={() => toggleMap(c.id)}
                                aria-expanded={openMapIds.includes(c.id)}
                              >
                                <MapPin className="h-3.5 w-3.5" />
                                {openMapIds.includes(c.id)
                                  ? 'Hide map'
                                  : 'View map'}
                              </Button>
                              {openMapIds.includes(c.id) && (
                                <div className="rounded-xl overflow-hidden border border-border/50 bg-muted/20">
                                  <iframe
                                    title={`Map: ${c.location_text}`}
                                    src={`https://maps.google.com/maps?q=${encodeURIComponent(c.location_text)}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
                                    width="100%"
                                    height="140"
                                    className="border-0"
                                    loading="lazy"
                                    referrerPolicy="no-referrer-when-downgrade"
                                  />
                                </div>
                              )}
                            </div>
                          )}

                          <div className="pt-2 mt-auto">
                            {isRegistered ? (
                              <div className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-emerald-500/10 text-emerald-700 font-semibold text-sm border border-emerald-500/20">
                                <UserCheck className="w-4 h-4" /> You are
                                Registered
                              </div>
                            ) : (
                              <Button
                                className="w-full font-semibold shadow-sm"
                                onClick={() => registerMutation.mutate(c.id)}
                                disabled={registrationsLoading || registerMutation.isPending}
                              >
                                {registerMutation.isPending
                                  ? 'Registering...'
                                  : 'Register Now'}
                              </Button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Past Competitions */}
            {pastComps.length > 0 && (
              <div className="space-y-4 pt-4 border-t border-border/50">
                <h3 className="text-sm font-bold tracking-tight text-muted-foreground flex items-center gap-2 uppercase">
                  <Clock className="w-4 h-4" /> Past Events History
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {pastComps.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-4 p-4 rounded-xl bg-muted/30 border border-border/40 hover:bg-muted/50 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {c.name}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
                          <Calendar className="w-3 h-3" />
                          {format(new Date(c.date), 'MMM d, yyyy')}
                          {c.location_text && (
                            <span className="truncate">
                              · {c.location_text}
                            </span>
                          )}
                        </p>
                      </div>
                      <Badge
                        variant="secondary"
                        className="text-[10px] shrink-0 font-medium"
                      >
                        Completed
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
</div>;}