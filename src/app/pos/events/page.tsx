"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import styles from "./events.module.scss";
import Spinner from "@/components/Spinner";
import EventPerformanceDashboard from "./EventPerformanceDashboard";

type EventRecord = {
  id: string;
  name: string;
  location?: string | null;
  is_active: boolean;
  start_date: string | null;
  end_date: string | null;
};

type ExpenseRecord = {
  id: string;
  event_id: string;
  category: string;
  description: string;
  amount: number;
  created_at: string;
};

type EventsTab = "overview" | "management";

const expenseCategories = ["Stand / piso", "Comida", "Sueldos", "Caseta", "Gasolina"];

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  }).format(amount);

export default function EventsPage() {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [managedEventName, setManagedEventName] = useState("");
  const [eventName, setEventName] = useState("");
  const [eventLocation, setEventLocation] = useState("");
  const [eventStartDate, setEventStartDate] = useState("");
  const [eventEndDate, setEventEndDate] = useState("");
  const [managedStartDate, setManagedStartDate] = useState("");
  const [managedEndDate, setManagedEndDate] = useState("");
  const [category, setCategory] = useState(expenseCategories[0]);
  const [customCategory, setCustomCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [status, setStatus] = useState("");
  const [performanceRefresh, setPerformanceRefresh] = useState(0);
  const [activeTab, setActiveTab] = useState<EventsTab>("overview");
  const [isSavingEvent, setIsSavingEvent] = useState(false);
  const [isSavingExpense, setIsSavingExpense] = useState(false);
  const [updatingEvent, setUpdatingEvent] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState("");
  const [editingExpenseAmount, setEditingExpenseAmount] = useState("");
  const [updatingExpense, setUpdatingExpense] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadEvents() {
      try {
        const response = await fetch("/api/events");
        const payload = (await response.json()) as { events?: EventRecord[]; message?: string };

        if (!response.ok) {
          throw new Error(payload.message ?? "No se pudieron cargar los eventos.");
        }

        if (!cancelled) {
          const loadedEvents = Array.isArray(payload.events) ? payload.events : [];
          setEvents(loadedEvents);
          const savedEvent = localStorage.getItem("moonie_kawaai_selected_event");
          const initialEvent = loadedEvents.find((event) => event.id === savedEvent) ?? loadedEvents[0];
          setSelectedEventId(initialEvent?.id ?? "");
          setManagedEventName(initialEvent?.name ?? "");
          setManagedStartDate(initialEvent?.start_date ?? "");
          setManagedEndDate(initialEvent?.end_date ?? "");
        }
      } catch (error) {
        if (!cancelled) {
          setStatus(error instanceof Error ? error.message : "No se pudieron cargar los eventos.");
        }
      }
    }

    void loadEvents();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadExpenses() {
      if (!selectedEventId) {
        setExpenses([]);
        return;
      }

      try {
        const response = await fetch(`/api/events/${encodeURIComponent(selectedEventId)}/expenses`);
        const payload = (await response.json()) as { expenses?: ExpenseRecord[]; message?: string };

        if (!response.ok) {
          throw new Error(payload.message ?? "No se pudieron cargar los gastos.");
        }

        if (!cancelled) {
          setExpenses(Array.isArray(payload.expenses) ? payload.expenses : []);
        }
      } catch (error) {
        if (!cancelled) {
          setStatus(error instanceof Error ? error.message : "No se pudieron cargar los gastos.");
        }
      }
    }

    void loadExpenses();
    return () => {
      cancelled = true;
    };
  }, [selectedEventId]);

  const selectedEvent = events.find((event) => event.id === selectedEventId);
  const totalExpenses = useMemo(
    () => expenses.reduce((sum, expense) => sum + Number(expense.amount ?? 0), 0),
    [expenses]
  );
  const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const tabs = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    const currentIndex = tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true");
    const nextIndex = event.key === "ArrowRight"
      ? (currentIndex + 1) % tabs.length
      : event.key === "ArrowLeft"
        ? (currentIndex - 1 + tabs.length) % tabs.length
        : event.key === "Home"
          ? 0
          : event.key === "End"
            ? tabs.length - 1
            : currentIndex;

    if (nextIndex === currentIndex || !tabs[nextIndex]) return;

    event.preventDefault();
    const nextTab = tabs[nextIndex];
    nextTab.focus();
    setActiveTab(nextTab.id === "event-management-tab" ? "management" : "overview");
  };

  async function handleCreateEvent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!eventName.trim() || !eventStartDate || !eventEndDate || isSavingEvent) return;
    if (eventEndDate < eventStartDate) {
      setStatus("La fecha de fin debe ser igual o posterior a la fecha de inicio.");
      return;
    }

    setIsSavingEvent(true);
    setStatus("");
    try {
      const response = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: eventName.trim(),
          location: eventLocation.trim(),
          start_date: eventStartDate,
          end_date: eventEndDate,
        }),
      });
      const payload = (await response.json()) as { event?: EventRecord; message?: string };

      if (!response.ok || !payload.event) {
        throw new Error(payload.message ?? "No se pudo guardar el evento.");
      }

      setEvents((current) => [
        ...current.filter((event) => event.id !== payload.event!.id),
        payload.event!,
      ]);
      setSelectedEventId(payload.event.id);
      setManagedStartDate(payload.event.start_date ?? "");
      setManagedEndDate(payload.event.end_date ?? "");
      localStorage.setItem("moonie_kawaai_selected_event", payload.event.id);
      setEventName("");
      setEventLocation("");
      setEventStartDate("");
      setEventEndDate("");
      setStatus(`Evento activo: ${payload.event.name}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "No se pudo guardar el evento.");
    } finally {
      setIsSavingEvent(false);
    }
  }

  async function handleSaveEventName() {
    const name = managedEventName.trim();
    if (!selectedEvent || !name || name === selectedEvent.name || updatingEvent) return;

    setUpdatingEvent(true);
    setStatus("");
    try {
      const response = await fetch(`/api/events/${encodeURIComponent(selectedEvent.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const payload = (await response.json()) as { event?: EventRecord; message?: string };

      if (!response.ok || !payload.event) {
        throw new Error(payload.message ?? "No se pudo actualizar el nombre del evento.");
      }

      setEvents((current) =>
        current.map((event) => event.id === payload.event!.id ? payload.event! : event)
      );
      setManagedEventName(payload.event.name);
      setStatus(`Nombre de evento actualizado a "${payload.event.name}".`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "No se pudo actualizar el nombre del evento.");
    } finally {
      setUpdatingEvent(false);
    }
  }

  async function handleSaveEventDates() {
    if (!selectedEvent || !managedStartDate || !managedEndDate || updatingEvent) return;
    if (managedEndDate < managedStartDate) {
      setStatus("La fecha de fin debe ser igual o posterior a la fecha de inicio.");
      return;
    }

    setUpdatingEvent(true);
    setStatus("");
    try {
      const response = await fetch(`/api/events/${encodeURIComponent(selectedEvent.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ start_date: managedStartDate, end_date: managedEndDate }),
      });
      const payload = (await response.json()) as { event?: EventRecord; message?: string };

      if (!response.ok || !payload.event) {
        throw new Error(payload.message ?? "No se pudieron guardar las fechas del evento.");
      }

      setEvents((current) =>
        current.map((event) => event.id === payload.event!.id ? payload.event! : event)
      );
      setManagedStartDate(payload.event.start_date ?? "");
      setManagedEndDate(payload.event.end_date ?? "");
      setStatus(`Fechas de ${payload.event.name} actualizadas.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "No se pudieron guardar las fechas del evento.");
    } finally {
      setUpdatingEvent(false);
    }
  }

  async function handleToggleEventStatus() {
    if (!selectedEvent || updatingEvent) return;

    const nextIsActive = !selectedEvent.is_active;
    setUpdatingEvent(true);
    setStatus("");

    try {
      const response = await fetch(`/api/events/${encodeURIComponent(selectedEvent.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: nextIsActive }),
      });
      const payload = (await response.json()) as { event?: EventRecord; message?: string };

      if (!response.ok || !payload.event) {
        throw new Error(payload.message ?? "No se pudo actualizar el evento.");
      }

      setEvents((current) =>
        current.map((event) => event.id === payload.event!.id ? payload.event! : event)
      );

      if (!nextIsActive && localStorage.getItem("moonie_kawaai_selected_event") === selectedEvent.id) {
        localStorage.setItem("moonie_kawaai_selected_event", "default");
      }

      setStatus(nextIsActive
        ? `${payload.event.name} reactivado. Ya puede seleccionarse en el POS.`
        : `${payload.event.name} cerrado. Se conserva en el historial y ya no acepta ventas.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "No se pudo actualizar el evento.");
    } finally {
      setUpdatingEvent(false);
    }
  }

  async function handleDeleteEvent() {
    if (!selectedEvent || updatingEvent) return;

    if (!window.confirm(
      `¿Eliminar "${selectedEvent.name}" y sus gastos? No se puede eliminar un evento que tenga ventas asociadas.`
    )) {
      return;
    }

    setUpdatingEvent(true);
    setStatus("");
    try {
      const response = await fetch(`/api/events/${encodeURIComponent(selectedEvent.id)}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as { message?: string };

      if (!response.ok) {
        throw new Error(payload.message ?? "No se pudo eliminar el evento.");
      }

      setEvents((current) => current.filter((event) => event.id !== selectedEvent.id));
      setSelectedEventId("");
      setExpenses([]);
      if (localStorage.getItem("moonie_kawaai_selected_event") === selectedEvent.id) {
        localStorage.setItem("moonie_kawaai_selected_event", "default");
      }
      setStatus(`Evento "${selectedEvent.name}" y sus gastos eliminados.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "No se pudo eliminar el evento.");
    } finally {
      setUpdatingEvent(false);
    }
  }

  async function handleCreateExpense(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const expenseCategory = category === "__custom__" ? customCategory.trim() : category;

    if (!selectedEventId || !expenseCategory || isSavingExpense) return;

    setIsSavingExpense(true);
    setStatus("");
    try {
      const response = await fetch(`/api/events/${encodeURIComponent(selectedEventId)}/expenses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: expenseCategory,
          amount: Number(amount),
        }),
      });
      const payload = (await response.json()) as { expense?: ExpenseRecord; message?: string };

      if (!response.ok || !payload.expense) {
        throw new Error(payload.message ?? "No se pudo guardar el gasto.");
      }

      setExpenses((current) => [payload.expense!, ...current]);
      setPerformanceRefresh((current) => current + 1);
      setAmount("");
      setCustomCategory("");
      setCategory(expenseCategories[0]);
      setStatus("Gasto registrado.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "No se pudo guardar el gasto.");
    } finally {
      setIsSavingExpense(false);
    }
  }

  async function handleSaveExpenseAmount(expense: ExpenseRecord) {
    const updatedAmount = Number(editingExpenseAmount);
    if (
      !selectedEventId ||
      !Number.isFinite(updatedAmount) ||
      updatedAmount <= 0 ||
      updatingExpense
    ) {
      setStatus("Ingresa un importe mayor que cero.");
      return;
    }

    setUpdatingExpense(true);
    setStatus("");
    try {
      const response = await fetch(
        `/api/events/${encodeURIComponent(selectedEventId)}/expenses`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expenseId: expense.id, amount: updatedAmount }),
        }
      );
      const payload = (await response.json()) as { expense?: ExpenseRecord; message?: string };

      if (!response.ok || !payload.expense) {
        throw new Error(payload.message ?? "No se pudo actualizar el gasto.");
      }

      setExpenses((current) =>
        current.map((item) => item.id === payload.expense!.id ? payload.expense! : item)
      );
      setPerformanceRefresh((current) => current + 1);
      setEditingExpenseId("");
      setEditingExpenseAmount("");
      setStatus("Importe del gasto actualizado.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "No se pudo actualizar el gasto.");
    } finally {
      setUpdatingExpense(false);
    }
  }

  return (
    <main className={styles.container}>
      <div className={styles.wrapper}>
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>Operación</p>
            <h1 className={styles.title}>Eventos</h1>
          </div>
          <div className={styles.navLinks}>
            <Link href="/pos/sales" className={styles.navLink}>Ventas</Link>
                        <Link href="/pos" className={styles.navLink}>POS</Link>
          </div>
        </header>

        <section className={styles.eventToolbar} aria-label="Evento seleccionado">
          <label className={styles.eventPicker}>
            <span className={styles.eventPickerLabel}>Evento</span>
            <select
              value={selectedEventId}
              onChange={(event) => {
                const eventId = event.target.value;
                const chosenEvent = events.find((item) => item.id === eventId);
                setSelectedEventId(eventId);
                setManagedEventName(chosenEvent?.name ?? "");
                setManagedStartDate(chosenEvent?.start_date ?? "");
                setManagedEndDate(chosenEvent?.end_date ?? "");
                setEditingExpenseId("");
                setEditingExpenseAmount("");
                localStorage.setItem(
                  "moonie_kawaai_selected_event",
                  chosenEvent?.is_active ? chosenEvent.id : "default"
                );
              }}
              className={styles.eventPickerSelect}
              aria-label="Seleccionar evento para ver o administrar"
            >
              <option value="">Selecciona un evento</option>
              {events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.name}{event.is_active ? "" : " · Cerrado"}
                </option>
              ))}
            </select>
          </label>
          {selectedEvent && (
            <span className={selectedEvent.is_active ? styles.statusActive : styles.statusInactive}>
              {selectedEvent.is_active ? "En curso" : "Cerrado"}
            </span>
          )}
        </section>

        <div
          className={styles.tabs}
          role="tablist"
          aria-label="Secciones de eventos"
          onKeyDown={handleTabKeyDown}
        >
          <button
            type="button"
            id="event-overview-tab"
            role="tab"
            aria-selected={activeTab === "overview"}
            aria-controls="event-overview-panel"
            tabIndex={activeTab === "overview" ? 0 : -1}
            className={`${styles.tab} ${activeTab === "overview" ? styles.activeTab : ""}`}
            onClick={() => setActiveTab("overview")}
          >
            Resumen
          </button>
          <button
            type="button"
            id="event-management-tab"
            role="tab"
            aria-selected={activeTab === "management"}
            aria-controls="event-management-panel"
            tabIndex={activeTab === "management" ? 0 : -1}
            className={`${styles.tab} ${activeTab === "management" ? styles.activeTab : ""}`}
            onClick={() => setActiveTab("management")}
          >
            Administración
          </button>
        </div>

        {status && <p role="status" className={styles.statusMessage}>{status}</p>}

        {activeTab === "overview" ? (
          <section
            id="event-overview-panel"
            className={styles.tabPanel}
            role="tabpanel"
            aria-labelledby="event-overview-tab"
            tabIndex={0}
          >
            <EventPerformanceDashboard
              eventId={selectedEventId}
              refreshKey={performanceRefresh}
            />
          </section>
        ) : (
          <section
            id="event-management-panel"
            className={styles.tabPanel}
            role="tabpanel"
            aria-labelledby="event-management-tab"
            tabIndex={0}
          >
          <section className={styles.mainContent}>
          <form onSubmit={handleCreateEvent} className={styles.createEventSection}>
            <h2 className={styles.sectionTitle}>Crear evento</h2>
            <label className={styles.formGroup}>
              <span className={styles.label}>Nombre del evento</span>
              <input required value={eventName} onChange={(event) => setEventName(event.target.value)} placeholder="Convención, bazar..." className={styles.input} />
            </label>
            <label className={styles.formGroup}>
              <span className={styles.label}>Lugar</span>
              <input value={eventLocation} onChange={(event) => setEventLocation(event.target.value)} placeholder="Recinto o ciudad" className={styles.input} />
            </label>
            <div className={styles.dateRow}>
              <label className={styles.formGroup}>
                <span className={styles.label}>Fecha de inicio</span>
                <input
                  required
                  type="date"
                  value={eventStartDate}
                  max={eventEndDate || undefined}
                  onChange={(event) => setEventStartDate(event.target.value)}
                  className={styles.input}
                />
              </label>
              <label className={styles.formGroup}>
                <span className={styles.label}>Fecha de fin</span>
                <input
                  required
                  type="date"
                  value={eventEndDate}
                  min={eventStartDate || undefined}
                  onChange={(event) => setEventEndDate(event.target.value)}
                  className={styles.input}
                />
              </label>
            </div>
            <button disabled={isSavingEvent || !eventName.trim() || !eventStartDate || !eventEndDate} className={styles.submitButton}>
              {isSavingEvent ? <Spinner size="sm" /> : null}
              {isSavingEvent ? "Guardando..." : "Crear y activar evento"}
            </button>
          </form>

          <section className={styles.managedEventSection}>
            {selectedEvent && (
              <>
                <div className={styles.flexWrapEnd}>
                  <label className={styles.fieldLabel}>
                    Nombre del evento
                    <input
                      required
                      value={managedEventName}
                      onChange={(event) => setManagedEventName(event.target.value)}
                      className={styles.input}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleSaveEventName()}
                    disabled={updatingEvent || !managedEventName.trim() || managedEventName.trim() === selectedEvent.name}
                    className={styles.secondaryButton}
                  >
                    Guardar nombre
                  </button>
                </div>
                <div className={styles.flexRow}>
                  <p className={styles.expensesLabel}>Lugar: {selectedEvent.location || "Sin especificar"}</p>
                  <span className={selectedEvent.is_active ? styles.statusActive : styles.statusInactive}>
                    {selectedEvent.is_active ? "Activo" : "Cerrado"}
                  </span>
                </div>
                <div className={styles.flexWrap}>
                  <label className={styles.label}>
                    Desde
                    <input
                      type="date"
                      required
                      value={managedStartDate}
                      max={managedEndDate || undefined}
                      onChange={(event) => setManagedStartDate(event.target.value)}
                      className={styles.input}
                    />
                  </label>
                  <label className={styles.label}>
                    Hasta
                    <input
                      type="date"
                      required
                      value={managedEndDate}
                      min={managedStartDate || undefined}
                      onChange={(event) => setManagedEndDate(event.target.value)}
                      className={styles.input}
                    />
                  </label>
                </div>
                <div className={styles.flexWrap}>
                  <button
                    type="button"
                    onClick={() => void handleSaveEventDates()}
                    disabled={updatingEvent || !managedStartDate || !managedEndDate ||
                      (managedStartDate === selectedEvent.start_date && managedEndDate === selectedEvent.end_date)}
                    className={styles.secondaryButton}
                  >
                    Guardar fechas
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleEventStatus()}
                    disabled={updatingEvent}
                    className={styles.secondaryButton}
                  >
                    {updatingEvent ? "Actualizando..." : selectedEvent.is_active ? "Cerrar evento" : "Reactivar evento"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteEvent()}
                    disabled={updatingEvent}
                    className={styles.dangerButton}
                  >
                    Eliminar evento
                  </button>
                </div>
              </>
            )}
            <div className={styles.expensesSummary}>
              <span className={styles.expensesLabel}>Gastos registrados</span>
              <strong className={styles.expensesTotal}>{formatCurrency(totalExpenses)}</strong>
            </div>
          </section>
        </section>

        <section className={styles.sectionRow}>
          <form onSubmit={handleCreateExpense} className={styles.expenseFormSection}>
            <h2 className={styles.sectionTitle}>Agregar gasto</h2>
            <label className={styles.label}>
              Categoría
              <select value={category} onChange={(event) => setCategory(event.target.value)} disabled={!selectedEventId} className={styles.input}>
                {expenseCategories.map((option) => <option key={option} value={option}>{option}</option>)}
                <option value="__custom__">Nueva categoría...</option>
              </select>
            </label>
            {category === "__custom__" && <label className={styles.label}>Nombre de categoría<input required value={customCategory} onChange={(event) => setCustomCategory(event.target.value)} placeholder="Ej. hospedaje" className={styles.input} /></label>}
            <label className={styles.label}>Importe<input required min="0.01" step="0.01" type="number" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" className={styles.input} /></label>
            <button disabled={!selectedEventId || isSavingExpense} className={styles.addExpenseButton}>
              {isSavingExpense ? <Spinner size="sm" /> : null}
              {isSavingExpense ? "Guardando..." : "Guardar gasto"}
            </button>
          </form>

          <section className={styles.expensesListSection}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>Gastos del evento</h2>
              <span className={styles.expensesLabel}>{expenses.length} registros</span>
            </div>
            {expenses.length === 0 ? (
              <p className={styles.noExpenses}>Selecciona un evento y registra sus gastos.</p>
            ) : (
              <div className={styles.expenseList}>
                {expenses.map((expense) => (
                  <article key={expense.id} className={styles.expenseRow}>
                    <div>
                      <p className={styles.expenseCategory}>{expense.category}</p>
                      <p className={styles.expenseDate}>{new Date(expense.created_at).toLocaleDateString("es-MX")}</p>
                    </div>
                    <div className={styles.expenseRowRight}>
                      {editingExpenseId === expense.id ? (
                        <>
                          <label className={styles.srOnly} htmlFor={`expense-amount-${expense.id}`}>
                            Importe de {expense.category}
                          </label>
                          <input
                            id={`expense-amount-${expense.id}`}
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={editingExpenseAmount}
                            onChange={(event) => setEditingExpenseAmount(event.target.value)}
                            className={styles.editAmountInput}
                          />
                          <button
                            type="button"
                            onClick={() => void handleSaveExpenseAmount(expense)}
                            disabled={updatingExpense || !editingExpenseAmount}
                            className={styles.smallButtonSuccess}
                          >
                            Guardar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingExpenseId("");
                              setEditingExpenseAmount("");
                            }}
                            disabled={updatingExpense}
                            className={styles.smallButton}
                          >
                            Cancelar
                          </button>
                        </>
                      ) : (
                        <>
                          <strong className={styles.expenseAmountDisplay}>{formatCurrency(Number(expense.amount))}</strong>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingExpenseId(expense.id);
                              setEditingExpenseAmount(String(expense.amount));
                            }}
                            className={styles.smallButtonPrimary}
                          >
                            Editar importe
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </section>
          </section>
        )}
      </div>
    </main>
  );
}