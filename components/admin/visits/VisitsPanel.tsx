"use client";

import * as React from "react";
import { AdminApiError, adminJson } from "@/lib/admin/apiClient";
import { btn } from "@/components/admin/AdminUi";
import { useToast } from "@/components/admin/Toast";
import { useConfirm } from "@/components/admin/ConfirmDialog";
import { visitStatusLabel, VISIT_STATUSES, type VisitStatus } from "@/lib/visits/rules";
import type { VisitRequest } from "@/types/visits";

const fieldClass =
  "w-full rounded-xl bg-white px-3 py-2.5 text-base text-gray-900 ring-1 ring-gray-300 outline-none focus:ring-2 focus:ring-meadow-500";

function formatWhen(iso: string | null) {
  if (!iso) return "Not set";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Not set";
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function puppyName(request: VisitRequest) {
  const live = request.dogs?.name;
  if (live) return live;
  return request.dog_id ? request.dog_name : `${request.dog_name} (listing removed)`;
}

export function VisitsPanel() {
  const { showToast } = useToast();
  const { confirm } = useConfirm();
  const [schemaMissing, setSchemaMissing] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [requests, setRequests] = React.useState<VisitRequest[]>([]);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");
  const [status, setStatus] = React.useState<VisitStatus>("new");
  const [confirmedLocal, setConfirmedLocal] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  const load = React.useCallback(async () => {
    const data = await adminJson<{ ok: true; requests: VisitRequest[] }>("/api/admin/visits");
    setRequests(data.requests);
    setSchemaMissing(false);
    setLoadError(null);
  }, []);

  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    load()
      .catch((error: unknown) => {
        if (!alive) return;
        if (error instanceof AdminApiError && error.status === 503) {
          setSchemaMissing(true);
          return;
        }
        setLoadError(error instanceof Error ? error.message : "Could not load visit requests.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [load]);

  const visible = requests.filter((request) => {
    const needle = query.trim().toLowerCase();
    if (!needle) return true;
    return `${request.buyer_name} ${request.buyer_phone ?? ""} ${request.buyer_email ?? ""} ${puppyName(request)}`
      .toLowerCase()
      .includes(needle);
  });

  const selected = requests.find((request) => request.id === selectedId) ?? null;

  React.useEffect(() => {
    if (!selected) return;
    setStatus(selected.status);
    setConfirmedLocal(toLocalInput(selected.confirmed_at));
  }, [selected]);

  async function save() {
    if (!selected || saving) return;
    setSaving(true);
    try {
      const confirmedAt = confirmedLocal ? new Date(confirmedLocal).toISOString() : null;
      const data = await adminJson<{ ok: true; request: VisitRequest }>(
        `/api/admin/visits/${selected.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ status, confirmed_at: confirmedAt }),
        }
      );
      setRequests((current) =>
        current
          .map((request) => (request.id === data.request.id ? data.request : request))
          .sort((a, b) => a.requested_at.localeCompare(b.requested_at))
      );
      showToast("Visit request saved.");
    } catch (error: unknown) {
      showToast(error instanceof Error ? error.message : "Could not save that request.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!selected || deleting) return;
    const name = selected.buyer_name;
    const ok = await confirm({
      title: `Delete ${name}'s visit request?`,
      message:
        "This permanently removes the request. It does not change the puppy, and it is not the same as marking the visit cancelled.",
      confirmLabel: "Delete request",
      cancelLabel: "Cancel",
      danger: true,
    });
    if (!ok) return;
    setDeleting(true);
    try {
      await adminJson(`/api/admin/visits/${selected.id}`, { method: "DELETE" });
      setRequests((current) => current.filter((request) => request.id !== selected.id));
      setSelectedId(null);
      showToast(`${name}'s visit request was deleted. The puppy was not changed.`);
    } catch (error: unknown) {
      if (error instanceof AdminApiError && error.status === 404) {
        setRequests((current) => current.filter((request) => request.id !== selected.id));
        setSelectedId(null);
        showToast("That request is already gone.");
        return;
      }
      showToast(error instanceof Error ? error.message : "Could not delete that request.", "error");
    } finally {
      setDeleting(false);
    }
  }

  if (schemaMissing) {
    return (
      <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50 p-6">
        <h2 className="text-xl font-extrabold text-gray-900">Visit booking is coming soon</h2>
        <p className="mt-2 text-base text-gray-600">
          The visit table is not in the database yet. Run the visit migration, then refresh this page.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <section className="lg:col-span-5">
        <form
          className="mb-3 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
          }}
        >
          <label className="sr-only" htmlFor="visit-search">
            Search visit requests
          </label>
          <input
            id="visit-search"
            className={fieldClass}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, puppy, phone, or email"
          />
        </form>
        {loading ? (
          <p className="text-base text-gray-600">Loading visit requests…</p>
        ) : loadError ? (
          <p className="text-base font-semibold text-red-700" role="alert">
            {loadError}
          </p>
        ) : visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50 p-6">
            <h2 className="text-xl font-extrabold text-gray-900">No visit requests</h2>
            <p className="mt-2 text-base text-gray-600">
              {query ? "Nothing matches that search." : "New requests will show up here, earliest first."}
            </p>
          </div>
        ) : (
          <ol className="grid gap-2">
            {visible.map((request) => {
              const active = request.id === selectedId;
              return (
                <li key={request.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(request.id)}
                    className={[
                      "w-full rounded-2xl border px-4 py-3 text-left",
                      active
                        ? "border-meadow-400 bg-meadow-50 ring-2 ring-meadow-200"
                        : "border-stone-200 bg-white hover:border-meadow-200",
                    ].join(" ")}
                    aria-pressed={active}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-lg font-extrabold text-gray-900">{request.buyer_name}</div>
                        <div className="text-sm text-gray-600">{puppyName(request)}</div>
                      </div>
                      <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-gray-700 ring-1 ring-stone-200">
                        {visitStatusLabel(request.status)}
                      </span>
                    </div>
                    <div className="mt-2 text-sm font-semibold text-gray-800">
                      Asked for {formatWhen(request.requested_at)}
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="lg:col-span-7">
        {!selected ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50 p-6">
            <h2 className="text-xl font-extrabold text-gray-900">Select a request</h2>
            <p className="mt-2 text-base text-gray-600">
              Confirm the time, reschedule it, or mark the visit completed. Selecting someone does not
              change anything.
            </p>
          </div>
        ) : (
          <div className="grid gap-4">
            <header>
              <h2 className="text-2xl font-extrabold text-gray-900">{selected.buyer_name}</h2>
              <p className="mt-1 text-base text-gray-700">
                {selected.buyer_phone || "No phone"}
                {" · "}
                {selected.buyer_email || "No email"}
              </p>
              <p className="mt-2 text-sm font-bold text-gray-800">
                {puppyName(selected)} · Asked for {formatWhen(selected.requested_at)}
              </p>
            </header>

            {selected.note ? (
              <p className="rounded-2xl bg-stone-50 px-4 py-3 text-base text-gray-800 ring-1 ring-stone-200">
                {selected.note}
              </p>
            ) : null}

            <fieldset className="grid gap-2">
              <legend className="text-sm font-bold text-gray-700">Status</legend>
              <div className="flex flex-wrap gap-2">
                {VISIT_STATUSES.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={status === option}
                    onClick={() => setStatus(option)}
                    className={[
                      "rounded-full px-3 py-1.5 text-sm font-bold ring-1",
                      status === option
                        ? "bg-meadow-700 text-white ring-meadow-700"
                        : "bg-white text-gray-800 ring-stone-300",
                    ].join(" ")}
                  >
                    {visitStatusLabel(option)}
                  </button>
                ))}
              </div>
            </fieldset>

            <label className="grid gap-1 text-sm font-bold text-gray-700">
              Confirmed time
              <input
                className={fieldClass}
                type="datetime-local"
                value={confirmedLocal}
                onChange={(event) => setConfirmedLocal(event.target.value)}
              />
              <span className="font-medium text-gray-500">
                Leave this blank to keep the time they asked for. Change it if you need to reschedule.
              </span>
            </label>

            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn("primary")} onClick={save} disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </button>
              <button type="button" className={btn("danger")} onClick={remove} disabled={deleting}>
                {deleting ? "Deleting…" : "Delete request"}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
