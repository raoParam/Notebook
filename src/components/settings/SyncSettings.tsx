'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { db, type Pairing } from '@/lib/db';
import { PairDevice } from '@/components/PairDevice';
import { DeletionActivity } from '@/components/DeletionActivity';
import { sectionDescStyle, sectionTitleStyle } from './styles';

export interface SyncSettingsProps {
  autoSyncEnabled: boolean;
  onToggleAutoSync?: (enabled: boolean) => void;
  onNotify: (notification: { type: 'success' | 'error'; message: string }) => void;
  pairings?: Pairing[];
  connectedPeerIds?: string[];
  onAddPairing?: (id: string, label: string) => Promise<unknown>;
  onRemovePairing?: (id: string) => Promise<void>;
}

export function SyncSettings({
  autoSyncEnabled,
  onToggleAutoSync,
  onNotify,
  pairings: propPairings,
  connectedPeerIds = [],
  onAddPairing,
  onRemovePairing,
}: SyncSettingsProps) {
  const [internalPairings, setInternalPairings] = useState<Pairing[]>([]);
  const [showPairModal, setShowPairModal] = useState(false);

  const loadPairings = useCallback(async () => {
    try {
      const items = await db.pairings.toArray();
      setInternalPairings(items);
    } catch (err) {
      console.warn('Failed to load pairings in settings:', err);
    }
  }, []);

  useEffect(() => {
    if (!propPairings) {
      void loadPairings();
    }
  }, [propPairings, loadPairings]);

  const activePairings = propPairings || internalPairings;

  const handleAddPairing = async (id: string, label: string) => {
    if (onAddPairing) {
      await onAddPairing(id, label);
    } else {
      await db.pairings.put({
        id,
        label,
        pairedAt: new Date().toISOString(),
      });
    }
    await loadPairings();
    onNotify({
      type: 'success',
      message: `Device "${label}" paired successfully.`,
    });
  };

  const handleRemovePairing = async (id: string) => {
    if (onRemovePairing) {
      await onRemovePairing(id);
    } else {
      await db.pairings.delete(id);
    }
    await loadPairings();
    onNotify({
      type: 'success',
      message: 'Pairing removed.',
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* ── Section 1: Device Pairing (P2P) ── */}
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 8,
          }}
        >
          <div>
            <h3 style={sectionTitleStyle}>Device Pairing (P2P)</h3>
            <p style={sectionDescStyle}>
              Pair this notebook directly with other devices over encrypted peer-to-peer WebTorrent rooms.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPairModal(true)}
            style={{
              padding: '7px 14px',
              fontSize: 12.5,
              fontWeight: 600,
              color: 'var(--color-action-primary-text)',
              background: 'var(--accent)',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              transition: 'background 0.15s ease',
            }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Pair New Device
          </button>
        </div>

        {/* Paired devices list */}
        <div
          style={{
            background: 'var(--bg-app)',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border)',
            padding: '12px 14px',
            marginTop: 8,
          }}
        >
          {activePairings.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '16px 8px',
                color: 'var(--ink-muted)',
                fontSize: 13,
              }}
            >
              No paired devices configured yet. Click &quot;Pair New Device&quot; to connect another phone, laptop, or browser.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {activePairings.map((p) => {
                const isOnline = connectedPeerIds.includes(p.id);
                return (
                  <div
                    key={p.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      background: 'var(--bg-paper)',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border)',
                      gap: 12,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: isOnline ? 'var(--success)' : 'var(--gold)',
                          flexShrink: 0,
                        }}
                        aria-hidden="true"
                      />
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 13,
                            fontWeight: 600,
                            color: 'var(--ink)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {p.label}
                        </div>
                        <div
                          style={{
                            fontSize: 11,
                            color: 'var(--ink-muted)',
                            marginTop: 1,
                          }}
                        >
                          {isOnline ? 'Connected' : 'Offline / Standby'}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Remove pairing "${p.label}"?`)) {
                          void handleRemovePairing(p.id);
                        }
                      }}
                      title={`Remove pairing ${p.label}`}
                      aria-label={`Remove pairing ${p.label}`}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--danger)',
                        cursor: 'pointer',
                        padding: '4px 6px',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: 12,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                      >
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <hr style={{ border: 'none', borderTop: '1px solid var(--border)' }} />

      {/* ── Section 2: Automatic Synchronization ── */}
      <div>
        <h3 style={sectionTitleStyle}>Automatic Synchronization</h3>
        <p style={sectionDescStyle}>
          Control whether this device automatically synchronizes notes with paired devices.
        </p>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          padding: '14px 16px',
          background: 'var(--bg-app)',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border)',
        }}
      >
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>Auto-sync</div>
          <p style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 3, lineHeight: 1.5 }}>
            Off by default. Automatic sync runs only when <strong>both</strong> this device and a
            connected paired device have Auto-sync enabled. Manual sync remains available at any
            time.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={autoSyncEnabled}
          aria-label="Toggle Auto-sync"
          onClick={() => {
            const next = !autoSyncEnabled;
            onToggleAutoSync?.(next);
            onNotify({
              type: 'success',
              message: next
                ? 'Auto-sync enabled for this device.'
                : 'Auto-sync disabled for this device.',
            });
          }}
          style={{
            width: 46,
            height: 26,
            borderRadius: 999,
            border: '1px solid var(--border)',
            background: autoSyncEnabled ? 'var(--accent)' : 'var(--bg-sidebar)',
            position: 'relative',
            cursor: 'pointer',
            flexShrink: 0,
            transition: 'background 0.15s ease',
          }}
        >
          <span
            style={{
              position: 'absolute',
              top: 2,
              left: autoSyncEnabled ? 22 : 2,
              width: 20,
              height: 20,
              borderRadius: '50%',
              background: autoSyncEnabled ? 'var(--color-action-primary-text)' : '#ffffff',
              boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
              transition: 'left 0.15s ease',
            }}
          />
        </button>
      </div>

      <hr style={{ border: 'none', borderTop: '1px solid var(--border)' }} />

      {/* ── Section 3: Deletion Activity ── */}
      <DeletionActivity />

      {/* Device Pairing Modal Popup */}
      {showPairModal && (
        <PairDevice
          pairings={activePairings}
          connectedPeerIds={connectedPeerIds}
          onAddPairing={handleAddPairing}
          onRemovePairing={handleRemovePairing}
          onClose={() => setShowPairModal(false)}
        />
      )}
    </div>
  );
}
