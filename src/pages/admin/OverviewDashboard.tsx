import React, { useState } from 'react';
import { useProducts } from '../../context/ProductContext';
import { useAuth } from '../../context/AuthContext';
import {
  TrendingUp, TrendingDown, ArrowUpRight, Users, UserPlus,
  Crown
} from 'lucide-react';

interface OverviewDashboardProps {
  onNavigateTab: (tab: any) => void;
  onOpenCreateOrder: () => void;
  onOpenCreateProduct: () => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  onNavigateTab,
}) => {
  const { orders, abandonedCarts, productClickAnalytics, coupons } = useProducts();
  const { systemUsers } = useAuth();

  const [timeRange, setTimeRange] = useState<'Diario' | 'Semanal' | 'Mensual'>('Mensual');
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  // Métricas 100% reales calculadas desde pedidos, usuarios, carritos y analítica real
  const validOrders = orders.filter(o => o.status !== 'cancelado');
  const totalSalesCOP = validOrders.reduce((sum, o) => sum + o.total_amount, 0);
  const totalOrdersCount = orders.length;
  const averageOrderValueCOP =
    validOrders.length > 0 ? Math.round(totalSalesCOP / validOrders.length) : 0;

  const totalProductViews = productClickAnalytics.reduce(
    (sum, item) => sum + (item.clicks || 0),
    0
  );

  const totalCheckoutAttempts = orders.length + abandonedCarts.length;
  const abandonmentRatePct =
    totalCheckoutAttempts > 0
      ? ((abandonedCarts.length / totalCheckoutAttempts) * 100).toFixed(1)
      : '0';

  const customerOrdersMap = new Map<string, { name: string; count: number; total: number }>();
  validOrders.forEach(o => {
    const key = (o.customer_email || o.customer_name || o.id).toLowerCase();
    const prev = customerOrdersMap.get(key) || { name: o.customer_name, count: 0, total: 0 };
    customerOrdersMap.set(key, {
      name: o.customer_name,
      count: prev.count + 1,
      total: prev.total + o.total_amount
    });
  });

  const uniqueCustomersCount = customerOrdersMap.size;
  const recurringCustomersCount = Array.from(customerOrdersMap.values()).filter(c => c.count > 1).length;
  const recurringCustomersPct =
    uniqueCustomersCount > 0 ? Math.round((recurringCustomersCount / uniqueCustomersCount) * 100) : 0;

  const topCustomers = Array.from(customerOrdersMap.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, 3);

  const vipClientsCount = systemUsers.filter(
    u => u.role === 'cliente' && (u.total_orders > 0 || u.status === 'activo')
  ).length;
  const totalClientsCount = Math.max(systemUsers.filter(u => u.role === 'cliente').length, uniqueCustomersCount);

  // Gráfica dinámica real en Pesos Colombianos (COP)
  const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const monthlyTotals = new Array(12).fill(0);
  validOrders.forEach(o => {
    const d = new Date(o.created_at);
    if (!isNaN(d.getTime())) {
      monthlyTotals[d.getMonth()] += o.total_amount;
    }
  });
  const maxMonthVal = Math.max(...monthlyTotals, 1);
  const monthlySales = monthNames.map((month, idx) => ({
    month,
    value: monthlyTotals[idx],
    height: monthlyTotals[idx] > 0 ? Math.max(6, Math.round((monthlyTotals[idx] / maxMonthVal) * 100)) : 0
  }));

  const weeklyTotals = [0, 0, 0, 0];
  validOrders.forEach(o => {
    const d = new Date(o.created_at);
    if (!isNaN(d.getTime())) {
      const weekIdx = Math.min(3, Math.floor((d.getDate() - 1) / 7));
      weeklyTotals[weekIdx] += o.total_amount;
    }
  });
  const maxWeekVal = Math.max(...weeklyTotals, 1);
  const weeklySales = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'].map((month, idx) => ({
    month,
    value: weeklyTotals[idx],
    height: weeklyTotals[idx] > 0 ? Math.max(6, Math.round((weeklyTotals[idx] / maxWeekVal) * 100)) : 0
  }));

  const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const dailyTotals = new Array(7).fill(0);
  validOrders.forEach(o => {
    const d = new Date(o.created_at);
    if (!isNaN(d.getTime())) {
      dailyTotals[d.getDay()] += o.total_amount;
    }
  });
  const maxDayVal = Math.max(...dailyTotals, 1);
  const dailySales = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((label) => {
    const idx = dayNames.indexOf(label);
    return {
      month: label,
      value: dailyTotals[idx],
      height: dailyTotals[idx] > 0 ? Math.max(6, Math.round((dailyTotals[idx] / maxDayVal) * 100)) : 0
    };
  });

  const currentChartData =
    timeRange === 'Mensual' ? monthlySales : timeRange === 'Semanal' ? weeklySales : dailySales;

  return (
    <div className="space-y-6 font-sans">
      {/* 1. Tarjetas de Acción Rápida (4 Pastel Pills con flecha superior derecha) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Crear Código de Descuento */}
        <button
          onClick={() => onNavigateTab('discounts')}
          className="text-left p-4 rounded-2xl bg-[#EEF2F6] hover:bg-[#E5ECF2] border border-[#DCE4EC] transition-all group flex flex-col justify-between h-24"
        >
          <div className="flex items-center justify-between w-full">
            <span className="font-sans font-semibold text-xs text-[#1E293B] group-hover:text-black">
              Crear Código de Descuento
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#64748B] group-hover:text-black transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
          <p className="text-[11px] text-[#64748B] font-sans">
            Configura descuentos por porcentaje o monto fijo en COP
          </p>
        </button>

        {/* Campaña de Correo */}
        <button
          onClick={() => onNavigateTab('marketing')}
          className="text-left p-4 rounded-2xl bg-[#FFF6E9] hover:bg-[#FEEDD6] border border-[#FDE6C8] transition-all group flex flex-col justify-between h-24"
        >
          <div className="flex items-center justify-between w-full">
            <span className="font-sans font-semibold text-xs text-[#78350F] group-hover:text-black">
              Campaña de Correo
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#B45309] group-hover:text-black transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
          <p className="text-[11px] text-[#92400E] font-sans">
            Envía boletines y novedades a estudios de arquitectura
          </p>
        </button>

        {/* Banner de Anuncio */}
        <button
          onClick={() => onNavigateTab('marketing')}
          className="text-left p-4 rounded-2xl bg-[#EAF8F0] hover:bg-[#DEF3E7] border border-[#D1EFE0] transition-all group flex flex-col justify-between h-24"
        >
          <div className="flex items-center justify-between w-full">
            <span className="font-sans font-semibold text-xs text-[#065F46] group-hover:text-black">
              Banner Promocional
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#059669] group-hover:text-black transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
          <p className="text-[11px] text-[#047857] font-sans">
            Muestra mensajes destacados en toda la tienda web
          </p>
        </button>

        {/* Ofertas por Paquete */}
        <button
          onClick={() => onNavigateTab('discounts')}
          className="text-left p-4 rounded-2xl bg-[#F3EFFB] hover:bg-[#ECE5F8] border border-[#E3D9F3] transition-all group flex flex-col justify-between h-24"
        >
          <div className="flex items-center justify-between w-full">
            <span className="font-sans font-semibold text-xs text-[#5B21B6] group-hover:text-black">
              Kits & Paquetes B2B
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#7C3AED] group-hover:text-black transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
          <p className="text-[11px] text-[#6D28D9] font-sans">
            Crea combos de herrajes con precios especiales
          </p>
        </button>
      </div>

      {/* 2. Cuadrícula Principal: Columna Izquierda (Métricas + Gráfica) | Columna Derecha (Clientes + Promociones) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* IZQUIERDA / CENTRO (2 Columnas): 6 Tarjetas de Métricas + Gráfica de Analítica de Ventas */}
        <div className="lg:col-span-2 space-y-6">
          {/* 6 Tarjetas de Métricas en Cuadrícula 3x2 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* 1. Ventas Totales (COP) */}
            <div className="bg-white border border-[#EAE7E1] rounded-2xl p-5 space-y-2 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
              <span className="text-xs text-[#71717A] font-sans font-medium block">
                Ventas Totales
              </span>
              <div className="text-xl sm:text-2xl font-bold font-sans text-[#18181B] tracking-tight">
                ${totalSalesCOP.toLocaleString('es-CO')}{' '}
                <span className="text-xs font-normal text-[#71717A]">COP</span>
              </div>
              <div className="pt-1 flex items-center gap-1.5 text-[11px] font-medium text-[#71717A]">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{validOrders.length} pedidos válidos</span>
              </div>
            </div>

            {/* 2. Pedidos */}
            <div className="bg-white border border-[#EAE7E1] rounded-2xl p-5 space-y-2 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
              <span className="text-xs text-[#71717A] font-sans font-medium block">
                Pedidos Totales
              </span>
              <div className="text-2xl sm:text-3xl font-bold font-sans text-[#18181B] tracking-tight">
                {totalOrdersCount.toLocaleString('es-CO')}
              </div>
              <div className="pt-1 flex items-center gap-1.5 text-[11px] font-medium text-[#71717A]">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Registros reales</span>
              </div>
            </div>

            {/* 3. Ticket Promedio (COP) */}
            <div className="bg-white border border-[#EAE7E1] rounded-2xl p-5 space-y-2 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
              <span className="text-xs text-[#71717A] font-sans font-medium block">
                Ticket Promedio
              </span>
              <div className="text-xl sm:text-2xl font-bold font-sans text-[#18181B] tracking-tight">
                ${averageOrderValueCOP.toLocaleString('es-CO')}{' '}
                <span className="text-xs font-normal text-[#71717A]">COP</span>
              </div>
              <div className="pt-1 flex items-center gap-1.5 text-[11px] font-medium text-[#71717A]">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Calculado sobre ventas</span>
              </div>
            </div>

            {/* 4. Clientes Recurrentes */}
            <div className="bg-white border border-[#EAE7E1] rounded-2xl p-5 space-y-2 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
              <span className="text-xs text-[#71717A] font-sans font-medium block">
                Clientes Recurrentes
              </span>
              <div className="text-2xl sm:text-3xl font-bold font-sans text-[#18181B] tracking-tight">
                {recurringCustomersPct}%
              </div>
              <div className="pt-1 flex items-center gap-1.5 text-[11px] font-medium text-[#71717A]">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{recurringCustomersCount} clientes con +1 pedido</span>
              </div>
            </div>

            {/* 5. Abandono de Carrito */}
            <div className="bg-white border border-[#EAE7E1] rounded-2xl p-5 space-y-2 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
              <span className="text-xs text-[#71717A] font-sans font-medium block">
                Abandono de Carrito
              </span>
              <div className="text-2xl sm:text-3xl font-bold font-sans text-[#18181B] tracking-tight">
                {abandonmentRatePct}%
              </div>
              <div className="pt-1 flex items-center gap-1.5 text-[11px] font-medium text-[#71717A]">
                <TrendingDown className="w-3.5 h-3.5" />
                <span>{abandonedCarts.length} carritos pendientes</span>
              </div>
            </div>

            {/* 6. Vistas de Productos */}
            <div className="bg-white border border-[#EAE7E1] rounded-2xl p-5 space-y-2 shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
              <span className="text-xs text-[#71717A] font-sans font-medium block">
                Vistas de Productos
              </span>
              <div className="text-2xl sm:text-3xl font-bold font-sans text-[#18181B] tracking-tight">
                {totalProductViews.toLocaleString('es-CO')}
              </div>
              <div className="pt-1 flex items-center gap-1.5 text-[11px] font-medium text-[#71717A]">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Interacciones registradas</span>
              </div>
            </div>
          </div>

          {/* Tarjeta de Gráfica de Analítica de Ventas (COP) */}
          <div className="bg-white border border-[#EAE7E1] rounded-2xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-sans text-base font-semibold text-[#18181B] normal-case">
                  Analítica de Ventas (COP)
                </h3>
                <span className="text-[11px] text-[#71717A]">
                  Facturación acumulada en Pesos Colombianos
                </span>
              </div>
              {/* Selector: Diario | Semanal | Mensual */}
              <div className="flex items-center p-1 bg-[#F4F4F5] rounded-full text-xs font-sans">
                {(['Diario', 'Semanal', 'Mensual'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setTimeRange(tab)}
                    className={`px-3 py-1 rounded-full transition-all font-medium ${
                      timeRange === tab
                        ? 'bg-[#18181B] text-white shadow-xs'
                        : 'text-[#71717A] hover:text-[#18181B]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {/* Área de Gráfica */}
            <div className="pt-4">
              <div className="relative h-64 flex items-end justify-between pl-12 pr-2">
                {/* Eje Y dinámico en COP */}
                <div className="absolute inset-y-0 left-0 flex flex-col justify-between text-[10px] text-[#A1A1AA] font-mono pointer-events-none select-none">
                  <span>{totalSalesCOP > 0 ? '100%' : '$0'}</span>
                  <span>{totalSalesCOP > 0 ? '75%' : ''}</span>
                  <span>{totalSalesCOP > 0 ? '50%' : ''}</span>
                  <span>{totalSalesCOP > 0 ? '25%' : ''}</span>
                  <span>$0</span>
                </div>

                {/* Líneas de referencia horizontales */}
                <div className="absolute inset-x-12 top-0 border-b border-dashed border-[#F4F4F5] pointer-events-none" />
                <div className="absolute inset-x-12 top-1/4 border-b border-dashed border-[#F4F4F5] pointer-events-none" />
                <div className="absolute inset-x-12 top-2/4 border-b border-dashed border-[#F4F4F5] pointer-events-none" />
                <div className="absolute inset-x-12 top-3/4 border-b border-dashed border-[#F4F4F5] pointer-events-none" />
                <div className="absolute inset-x-12 bottom-0 border-b border-[#E4E4E7] pointer-events-none" />

                {/* Barras Verticales */}
                {currentChartData.map((item, idx) => {
                  const isHovered = hoveredMonth === idx;
                  return (
                    <div
                      key={item.month}
                      className="flex-1 flex flex-col items-center justify-end h-full relative group cursor-pointer px-1"
                      onMouseEnter={() => setHoveredMonth(idx)}
                      onMouseLeave={() => setHoveredMonth(null)}
                    >
                      {/* Tooltip en Pesos Colombianos */}
                      {isHovered && (
                        <div className="absolute -top-10 z-20 bg-[#18181B] text-white text-[11px] font-sans font-medium px-2.5 py-1 rounded-md shadow-lg whitespace-nowrap animate-fade-in pointer-events-none">
                          ${item.value.toLocaleString('es-CO')} COP
                        </div>
                      )}

                      {/* Barra con degradado dorado idéntica a la imagen de referencia */}
                      <div
                        style={{ height: `${item.height}%` }}
                        className={`w-full max-w-[28px] rounded-t-lg transition-all duration-300 ${
                          isHovered
                            ? 'bg-gradient-to-t from-[#F59E0B] to-[#FCD34D] opacity-100 scale-102'
                            : 'bg-gradient-to-t from-[#FDE68A] via-[#FBBF24] to-[#F59E0B] opacity-80 group-hover:opacity-100'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Etiquetas del Eje X */}
              <div className="flex justify-between pl-12 pr-2 pt-3 text-[11px] text-[#A1A1AA] font-sans">
                {currentChartData.map(item => (
                  <span key={item.month} className="flex-1 text-center font-medium">
                    {item.month}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* COLUMNA DERECHA: Resumen de Clientes + Promociones Activas */}
        <div className="space-y-6">
          {/* Tarjeta 1: Resumen de Clientes */}
          <div className="bg-white border border-[#EAE7E1] rounded-2xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-6">
            <h3 className="font-sans text-base font-semibold text-[#18181B] normal-case">
              Resumen de Clientes
            </h3>

            {/* 3 Filas de Métricas */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#EFF6FF] text-[#3B82F6] flex items-center justify-center">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#18181B]">Clientes con Pedidos</div>
                    <div className="text-[10px] text-[#A1A1AA]">Únicos registrados</div>
                  </div>
                </div>
                <span className="font-sans font-bold text-sm text-[#18181B]">{uniqueCustomersCount}</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#FEF3C7] text-[#D97706] flex items-center justify-center">
                    <Crown className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#18181B]">Clientes VIP & Estudios</div>
                    <div className="text-[10px] text-[#A1A1AA]">Activos</div>
                  </div>
                </div>
                <span className="font-sans font-bold text-sm text-[#18181B]">{vipClientsCount}</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#ECFDF5] text-[#10B981] flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#18181B]">Total de Clientes</div>
                    <div className="text-[10px] text-[#A1A1AA]">Histórico registrado</div>
                  </div>
                </div>
                <span className="font-sans font-bold text-sm text-[#18181B]">
                  {totalClientsCount.toLocaleString('es-CO')}
                </span>
              </div>
            </div>

            {/* Mejores Clientes en COP */}
            <div className="pt-2 border-t border-[#F4F4F5] space-y-3">
              <span className="text-xs font-semibold text-[#71717A] block">
                Mejores Clientes (COP)
              </span>
              {topCustomers.length === 0 ? (
                <p className="text-xs text-[#A1A1AA] py-2">
                  Sin pedidos registrados todavía.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {topCustomers.map(cust => (
                    <div key={cust.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-[#F4F4F5] border border-black/10 flex items-center justify-center font-bold text-[11px] text-[#18181B]">
                          {cust.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-[#18181B] leading-tight">{cust.name}</div>
                          <div className="text-[10px] text-[#A1A1AA]">{cust.count} pedido(s)</div>
                        </div>
                      </div>
                      <span className="font-semibold text-[#10B981] text-[11px]">
                        ${cust.total.toLocaleString('es-CO')} COP
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Retención de Clientes */}
            <div className="pt-2 border-t border-[#F4F4F5] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#18181B]">Retención de Clientes</span>
                <span className="font-bold text-[#10B981]">{recurringCustomersPct}%</span>
              </div>
              <div className="w-full bg-[#F4F4F5] h-2 rounded-full overflow-hidden">
                <div className="bg-[#10B981] h-full rounded-full" style={{ width: `${recurringCustomersPct}%` }} />
              </div>
              <span className="text-[10px] text-[#A1A1AA] block">
                Basado en pedidos reales completados
              </span>
            </div>
          </div>

          {/* Tarjeta 2: Promociones Activas */}
          <div className="bg-white border border-[#EAE7E1] rounded-2xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-4">
            <h3 className="font-sans text-base font-semibold text-[#18181B] normal-case">
              Cupones Activos
            </h3>

            {coupons.filter(c => c.is_active).length === 0 ? (
              <p className="text-xs text-[#A1A1AA] py-2">
                No hay cupones activos creados aún.
              </p>
            ) : (
              <div className="space-y-3">
                {coupons.filter(c => c.is_active).slice(0, 3).map(c => (
                  <div key={c.id} className="flex items-center justify-between p-3 bg-[#FAF9F7] rounded-xl border border-black/5">
                    <div>
                      <div className="text-xs font-semibold text-[#18181B]">{c.code}</div>
                      <div className="text-[10px] text-[#71717A]">
                        {c.discount_type === 'percentage' ? `${c.discount_value}%` : `$${c.discount_value.toLocaleString('es-CO')} COP`} · {c.usage_count || 0} usos
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-[#10B981] bg-[#ECFDF5] px-2.5 py-1 rounded-full border border-[#A7F3D0]">
                      Activo
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
