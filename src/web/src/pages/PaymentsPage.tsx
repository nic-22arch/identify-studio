import { useCallback, useEffect, useState, type FormEvent } from "react";

import { ApiError } from "../api/client";
import {
  checkMomoPaymentStatus,
  getAssessmentPrices,
  getMyPayments,
  initiateMomoPayment,
  submitManualPayment,
  type AssessmentPrice,
  type AssessmentType,
  type PaymentRecord,
} from "../api/payments";
import { useAuth } from "../hooks/useAuth";

function formatAmount(amount: string | number, currency = "GHS") {
  const value = Number(amount);
  if (!Number.isFinite(value)) return `${currency} ${amount}`;
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function readableError(error: unknown) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}

export function PaymentsPage() {
  const { token, user } = useAuth();
  const [prices, setPrices] = useState<AssessmentPrice[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [assessmentType, setAssessmentType] = useState<AssessmentType>("core");
  const [phone, setPhone] = useState("");
  const [transactionReference, setTransactionReference] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [priceData, paymentData] = await Promise.all([
        getAssessmentPrices(token),
        getMyPayments(token),
      ]);
      setPrices(priceData);
      setPayments(paymentData);
    } catch (err) {
      setError(readableError(err));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const selectedPrice = prices.find(
    (price) => price.assessment_type === assessmentType,
  );

  const handleMomoSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) return;

    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      const payment = await initiateMomoPayment(
        token,
        assessmentType,
        phone.trim(),
      );
      setNotice(
        `Payment request recorded (${payment.id}). Approve the MTN MoMo prompt if it arrives, then check the payment status below. The request itself does not confirm payment.`,
      );
      setPhone("");
      await refresh();
    } catch (err) {
      setError(readableError(err));
      // A network timeout does not prove MTN rejected the request.
      // Refresh the list before the student considers retrying.
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleManualSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) return;

    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      const payment = await submitManualPayment(
        token,
        assessmentType,
        transactionReference.trim(),
      );
      setNotice(
        `Transaction reference submitted for review. Your payment status is ${payment.status}.`,
      );
      setTransactionReference("");
      await refresh();
    } catch (err) {
      setError(readableError(err));
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleCheckStatus = async (payment: PaymentRecord) => {
    if (!token) return;

    setCheckingId(payment.id);
    setError(null);
    setNotice(null);

    try {
      const updated = await checkMomoPaymentStatus(token, payment.id);
      setNotice(`Payment status: ${updated.status}.`);
      await refresh();
    } catch (err) {
      setError(readableError(err));
      await refresh();
    } finally {
      setCheckingId(null);
    }
  };

  return (
    <section>
      <h1 className="page-title">Assessment payments</h1>
      <p>
        Welcome{user?.user_metadata?.full_name
          ? `, ${user.user_metadata.full_name}`
          : ""}. Choose an assessment and submit your payment details.
      </p>

      {error && <div className="error-text" role="alert">{error}</div>}
      {notice && (
        <div className="card" role="status" style={{ marginBottom: 16 }}>
          {notice}
        </div>
      )}

      <div className="stat-grid">
        {(["core", "shs"] as const).map((type) => {
          const price = prices.find((item) => item.assessment_type === type);
          return (
            <button
              className="card"
              key={type}
              type="button"
              onClick={() => setAssessmentType(type)}
              aria-pressed={assessmentType === type}
              style={{
                textAlign: "left",
                cursor: "pointer",
                border: assessmentType === type
                  ? "2px solid var(--color-gold)"
                  : "1px solid var(--color-border)",
                font: "inherit",
              }}
            >
              <h2>{type === "core" ? "Core assessment" : "SHS assessment"}</h2>
              <p>
                {price
                  ? formatAmount(price.price_g)
                  : loading
                    ? "Loading price…"
                    : "Price not configured"}
              </p>
              <span>{assessmentType === type ? "Selected" : "Select assessment"}</span>
            </button>
          );
        })}
      </div>

      {!loading && !selectedPrice && (
        <p className="error-text">
          A price is not configured for this assessment yet. Please contact the administrator.
        </p>
      )}

      <div className="card" style={{ marginBottom: 20 }}>
        <h2>Pay with MTN MoMo</h2>
        <p>
          Enter the MTN MoMo number to request payment. If a prompt arrives,
          review and approve it on your phone. Your status may remain pending
          while MTN processes the payment.
        </p>
        <form onSubmit={handleMomoSubmit}>
          <div className="form-field">
            <label htmlFor="assessment-type-momo">Assessment</label>
            <select
              id="assessment-type-momo"
              value={assessmentType}
              onChange={(event) =>
                setAssessmentType(event.target.value as AssessmentType)
              }
            >
              <option value="core">Core assessment</option>
              <option value="shs">SHS assessment</option>
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="momo-phone">MTN MoMo phone number</label>
            <input
              id="momo-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              placeholder="e.g. 0241234567"
              minLength={10}
              maxLength={15}
              pattern="[0-9]{10,15}"
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </div>
          <button
            className="btn btn-primary"
            type="submit"
            disabled={busy || loading || !selectedPrice}
          >
            {busy ? "Submitting…" : "Request MTN MoMo payment"}
          </button>
        </form>
      </div>

      <div className="card" style={{ marginBottom: 28 }}>
        <h2>Already paid? Submit your transaction reference</h2>
        <p>
          Use this option if you completed a MoMo payment separately. An
          administrator must review the reference before it is approved.
        </p>
        <form onSubmit={handleManualSubmit}>
          <div className="form-field">
            <label htmlFor="assessment-type-manual">Assessment</label>
            <select
              id="assessment-type-manual"
              value={assessmentType}
              onChange={(event) =>
                setAssessmentType(event.target.value as AssessmentType)
              }
            >
              <option value="core">Core assessment</option>
              <option value="shs">SHS assessment</option>
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="transaction-reference">MoMo transaction reference</label>
            <input
              id="transaction-reference"
              type="text"
              minLength={4}
              maxLength={120}
              required
              value={transactionReference}
              onChange={(event) => setTransactionReference(event.target.value)}
              placeholder="Enter the reference from your transaction"
            />
          </div>
          <button
            className="btn btn-primary"
            type="submit"
            disabled={busy || loading || !selectedPrice}
          >
            {busy ? "Submitting…" : "Submit reference for review"}
          </button>
        </form>
      </div>

      <div>
        <h2 className="section-heading">My payment history</h2>
        <button
          className="btn btn-secondary"
          type="button"
          onClick={() => void refresh()}
          disabled={loading}
        >
          {loading ? "Refreshing…" : "Refresh history"}
        </button>

        {loading ? (
          <p>Loading payment history…</p>
        ) : payments.length === 0 ? (
          <div className="empty-state-panel" style={{ marginTop: 16 }}>
            <p className="empty-state-title">No payments yet</p>
            <p className="empty-state-body">
              Your submitted payment records will appear here.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: "auto", marginTop: 16 }}>
            <table>
              <thead>
                <tr>
                  <th>Assessment</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id}>
                    <td>{payment.assessment_type.toUpperCase()}</td>
                    <td>{formatAmount(payment.amount_g, payment.currency || "GHS")}</td>
                    <td>
                      {payment.payment_origin === "mtn_api"
                        ? "MTN MoMo request"
                        : "Manual reference"}
                    </td>
                    <td>
                      <span className={`badge badge-${payment.status}`}>
                        {payment.status}
                      </span>
                    </td>
                    <td>{formatDate(payment.submitted_at)}</td>
                    <td>
                      {payment.payment_origin === "mtn_api" &&
                        payment.status === "pending" && (
                          <button
                            className="btn btn-secondary"
                            type="button"
                            disabled={checkingId === payment.id}
                            onClick={() => void handleCheckStatus(payment)}
                          >
                            {checkingId === payment.id
                              ? "Checking…"
                              : "Check status"}
                          </button>
                        )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
