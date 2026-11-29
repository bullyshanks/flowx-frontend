'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Users, Loader2, RefreshCw, Check, X, MapPin, Phone, IdCard, Wallet, ShieldAlert, Ban, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi, VendorListItem } from '@/lib/admin-services';
import { productsApi } from '@/lib/services';
import {
  PageHeader, Table, Th, Td, StatusBadge, statusToBadge, Button, EmptyState,
} from '@/components/admin/ui';
import KycReviewModal from '@/components/admin/KycReviewModal';
import { formatDate } from '@/lib/utils';
import type { Zone, Product } from '@/types';

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'SUSPENDED', label: 'Suspended' },
];

export default function AdminVendorsPage() {
  const [vendors, setVendors] = useState<VendorListItem[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [editingZone, setEditingZone] = useState<string | null>(null);
  const [kycTarget, setKycTarget] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const list = await adminApi.listVendors({ status: statusFilter || undefined });
      setVendors(list);
    } catch {
      toast.error('Failed to load vendors');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [statusFilter]);

  useEffect(() => {
    productsApi.getZones().then(setZones).catch(() => {});
    productsApi.getAll().then(setProducts).catch(() => {});
  }, []);

  // VendorProduct rows are opt-out: the vendor supplies every active product
  // except the ones listed (picked at signup, or toggled off in their portal).
  const suppliedProducts = (v: VendorListItem) => {
    const off = new Set((v.vendorProducts || []).map((vp) => vp.productId));
    return products.filter((p) => !off.has(p.id));
  };

  const handleApprove = async (id: string) => {
    try {
      await adminApi.approveVendor(id);
      toast.success('Vendor approved — let them know on WhatsApp');
      load();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || 'Failed');
    }
  };

  const handleReject = async (id: string) => {
    const reason = prompt('Reason for rejection (optional):');
    if (reason === null) return;
    try {
      await adminApi.rejectVendor(id, reason || undefined);
      toast.success('Vendor rejected');
      load();
    } catch {
      toast.error('Failed to reject');
    }
  };

  const handleSuspend = async (id: string) => {
    const reason = prompt('Reason for suspension (optional):');
    if (reason === null) return;
    try {
      const { message } = await adminApi.suspendVendor(id, reason || undefined);
      toast.success(message);
      load();
    } catch {
      toast.error('Failed to suspend vendor');
    }
  };

  const handleReactivate = async (id: string) => {
    try {
      const { message } = await adminApi.suspendVendor(id);
      toast.success(message);
      load();
    } catch {
      toast.error('Failed to reactivate vendor');
    }
  };

  const handleChangeZone = async (vendorId: string, zoneId: string) => {
    try {
      await adminApi.changeVendorZone(vendorId, zoneId);
      toast.success('Zone updated');
      setEditingZone(null);
      load();
    } catch {
      toast.error('Failed to update zone');
    }
  };

  const pendingCount = vendors.filter((v) => v.vendorStatus === 'PENDING').length;

  return (
    <>
      <PageHeader
        title="Vendors"
        subtitle={
          pendingCount > 0
            ? `${pendingCount} vendor${pendingCount !== 1 ? 's' : ''} awaiting approval`
            : 'Manage delivery partners'
        }
        actions={
          <Button variant="secondary" onClick={load}>
            <RefreshCw size={14} /> Refresh
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2 mb-6">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setStatusFilter(f.value)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              statusFilter === f.value
                ? 'bg-electric text-white'
                : 'bg-white/5 text-white/65 border border-white/10 hover:bg-white/10'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin text-electric" size={32} />
        </div>
      ) : vendors.length === 0 ? (
        <EmptyState icon={Users} title="No vendors found" description="Vendor applications will appear here." />
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Vendor</Th>
              <Th>Phone</Th>
              <Th>CNIC</Th>
              <Th>Zone</Th>
              <Th>Products</Th>
              <Th>Status</Th>
              <Th>KYC</Th>
              <Th>Storefront</Th>
              <Th>Orders</Th>
              <Th>Joined</Th>
              <Th>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {vendors.map((v) => (
              <tr key={v.id} className="hover:bg-white/[0.02]">
                <Td>
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-electric to-flowgreen flex items-center justify-center font-syne font-bold text-sm flex-shrink-0">
                      {v.name?.[0]}
                    </div>
                    <div>
                      <div className="font-semibold text-white">{v.name}</div>
                      {v.businessName && <div className="text-[11px] text-white/50">{v.businessName}</div>}
                    </div>
                  </div>
                </Td>
                <Td className="text-white/75 text-xs font-mono">{v.phone}</Td>
                <Td className="text-white/45 text-xs font-mono">{v.cnic || '—'}</Td>
                <Td>
                  {editingZone === v.id ? (
                    <select
                      autoFocus
                      defaultValue={v.zone?.id || ''}
                      onChange={(e) => handleChangeZone(v.id, e.target.value)}
                      onBlur={() => setEditingZone(null)}
                      className="bg-navy border border-electric rounded-lg text-white text-xs px-2 py-1.5"
                    >
                      {zones.map((z) => (
                        <option key={z.id} value={z.id} className="bg-navy">
                          {z.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <button
                      onClick={() => setEditingZone(v.id)}
                      className="text-cyan2 text-sm hover:underline cursor-pointer"
                    >
                      {v.zone?.name || 'Set zone'}
                    </button>
                  )}
                </Td>
                <Td>
                  {products.length === 0 ? (
                    <span className="text-white/40 text-xs">—</span>
                  ) : (() => {
                    const supplied = suppliedProducts(v);
                    if (supplied.length === products.length) return <span className="text-white/60 text-xs">All products</span>;
                    if (supplied.length === 0) return <span className="text-white/40 text-xs">None in stock</span>;
                    return (
                      <div className="flex flex-wrap gap-1 min-w-[180px] max-w-[260px]">
                        {supplied.map((p) => (
                          <span key={p.id} className="text-[10px] text-white/75 bg-white/[0.06] border border-white/10 rounded px-1.5 py-0.5 whitespace-nowrap">
                            {p.name}
                          </span>
                        ))}
                      </div>
                    );
                  })()}
                </Td>
                <Td>
                  {v.vendorStatus && (
                    <StatusBadge variant={statusToBadge(v.vendorStatus)}>
                      {v.vendorStatus}
                    </StatusBadge>
                  )}
                </Td>
                <Td>
                  <button
                    onClick={() => setKycTarget(v.id)}
                    className="inline-flex items-center gap-1.5 hover:opacity-80 transition"
                    title="View KYC submission"
                  >
                    <StatusBadge variant={statusToBadge(v.kycStatus || 'NOT_SUBMITTED')}>
                      {(v.kycStatus || 'NOT_SUBMITTED').replace('_', ' ')}
                    </StatusBadge>
                    <ShieldAlert size={13} className="text-white/40" />
                  </button>
                </Td>
                <Td>
                  <div className="flex flex-col gap-1">
                    <span className={`text-[11px] font-semibold ${v.isOpen === false ? 'text-red-400' : 'text-flowgreen'}`}>
                      {v.isOpen === false ? 'Closed' : 'Open'}
                    </span>
                    <span className={`text-[11px] ${v.stockStatus === false ? 'text-red-400' : 'text-white/50'}`}>
                      {v.stockStatus === false ? 'Out of stock' : 'In stock'}
                    </span>
                  </div>
                </Td>
                <Td className="font-semibold text-white">{v._count?.assignedOrders || 0}</Td>
                <Td className="text-white/55 text-xs">{formatDate(v.createdAt)}</Td>
                <Td>
                  <div className="flex gap-1.5">
                    {v.vendorStatus === 'PENDING' && (
                      <>
                        <Button size="sm" variant="success" onClick={() => handleApprove(v.id)}>
                          <Check size={12} /> Approve
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => handleReject(v.id)}>
                          <X size={12} /> Reject
                        </Button>
                      </>
                    )}
                    {v.vendorStatus === 'APPROVED' && (
                      <>
                        <Link href={`/admin/finance?tab=wallets&vendor=${v.id}`}>
                          <Button size="sm" variant="secondary">
                            <Wallet size={12} /> View Wallet
                          </Button>
                        </Link>
                        <Button size="sm" variant="danger" onClick={() => handleSuspend(v.id)}>
                          <Ban size={12} /> Suspend
                        </Button>
                      </>
                    )}
                    {v.vendorStatus === 'SUSPENDED' && (
                      <Button size="sm" variant="success" onClick={() => handleReactivate(v.id)}>
                        <RotateCcw size={12} /> Reactivate
                      </Button>
                    )}
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      {kycTarget && (
        <KycReviewModal
          userId={kycTarget}
          onClose={() => setKycTarget(null)}
          onReviewed={() => { setKycTarget(null); load(); }}
        />
      )}
    </>
  );
}
