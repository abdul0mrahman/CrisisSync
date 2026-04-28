import { useEffect, useState } from "react";
import { getIncidents, onIncidents, getEvents, onEvents } from "@/lib/store";
import type { IncidentRow, SystemEventRow } from "@/lib/incident-types";

export function useIncidents() {
  const [incidents, setIncidents] = useState<IncidentRow[]>(getIncidents);
  useEffect(() => onIncidents(() => setIncidents(getIncidents())), []);
  return incidents;
}

export function useSystemEvents(limit = 80) {
  const [events, setEvents] = useState<SystemEventRow[]>(() => getEvents(limit));
  useEffect(() => onEvents(() => setEvents(getEvents(limit))), [limit]);
  return events;
}
