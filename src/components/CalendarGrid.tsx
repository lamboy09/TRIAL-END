import React from 'react';
import { getDaysInMonth, getFirstDayOfMonth } from '../lib/dateUtils';
import { addMonths, subMonths, isSameMonth, format } from 'date-fns';
import { Icon } from '@iconify-icon/react';
import getSymbolFromCurrency from 'currency-symbol-map';
import styles from './CalendarGrid.module.css';
import { Subscription as AppSubscription } from '@/types';
import { getBillingDaysInMonth } from '@/lib/recurrence';
import SubscriptionIcon from '@/components/SubscriptionIcon';

interface CalendarSubscription {
  id?: number | string;
  name?: string;
  icon?: string;
  color?: string;
  dueDate?: string;
  intervalUnit?: string;
  intervalValue?: number;
  amount?: number;
  currency?: string;
  showCurrencySymbol?: boolean;
  account?: string;
}

interface CalendarGridProps {
  subscriptions: AppSubscription[];
  onDateClick: (date: Date) => void;
  currentDate: Date;
  /** When provided, a month header with previous/next/today controls is shown. */
  onMonthChange?: (date: Date) => void;
}

function CalendarGrid({ subscriptions, onDateClick, currentDate, onMonthChange }: CalendarGridProps) {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const today = new Date();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDayOfMonth = getFirstDayOfMonth(year, month);

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Map subscriptions by date
  const subscriptionsByDate: { [key: number]: CalendarSubscription[] } = {};
  
  subscriptions.forEach(sub => {
    const intervalValue = sub.intervalValue ?? sub.interval_value;

    getBillingDaysInMonth(sub, year, month).forEach(day => {
      if (!subscriptionsByDate[day]) {
        subscriptionsByDate[day] = [];
      }

      subscriptionsByDate[day].push({
        id: sub.id,
        name: sub.name,
        icon: sub.icon,
        color: sub.color,
        dueDate: sub.dueDate || sub.due_date,
        intervalUnit: sub.intervalUnit || sub.interval_unit,
        intervalValue: intervalValue === undefined ? undefined : Number(intervalValue),
        amount: sub.amount,
        currency: sub.currency,
        showCurrencySymbol: (sub as AppSubscription & { showCurrencySymbol?: boolean }).showCurrencySymbol,
        account: sub.account
      });
    });
  });

  const isCurrentMonth = isSameMonth(currentDate, today);

  return (
    <div className={styles.calendarContainer}>
      {onMonthChange && (
        <div className={styles.calendarHeader}>
          <button
            type="button"
            className={styles.navButton}
            onClick={() => onMonthChange(subMonths(currentDate, 1))}
            aria-label="Previous month"
            data-label="Previous month"
          >
            <Icon icon="mdi:chevron-left" />
          </button>
          <span className={styles.monthTitle}>{format(currentDate, 'MMMM yyyy')}</span>
          <button
            type="button"
            className={styles.navButton}
            onClick={() => onMonthChange(addMonths(currentDate, 1))}
            aria-label="Next month"
            data-label="Next month"
          >
            <Icon icon="mdi:chevron-right" />
          </button>
          {!isCurrentMonth && (
            <button
              type="button"
              className={`${styles.navButton} ${styles.todayButton}`}
              onClick={() => onMonthChange(new Date())}
            >
              Today
            </button>
          )}
        </div>
      )}
      <div className={styles.calendarGrid}>
        {daysOfWeek.map((day) => (
          <div key={day} className={styles.calendarDayHeader}>
            {day}
          </div>
        ))}
        {Array(firstDayOfMonth)
          .fill(null)
          .map((_, index) => (
            <div key={`empty-${index}`} className={`${styles.calendarDay} ${styles.empty}`}></div>
          ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const subs = subscriptionsByDate[day] || [];
          const isToday =
            year === today.getFullYear() &&
            month === today.getMonth() &&
            day === today.getDate();
          return (
            <div
              key={day}
              className={`${styles.calendarDay} ${isToday ? styles.today : ''}`}
              onClick={() => onDateClick(new Date(year, month, day))}
            >
              <div className={styles.dateNumber}>{day}</div>
              <div className={styles.subscriptions}>
                {subs.map((sub, index) => {
                  const tooltipParts: string[] = [sub.name || 'Subscription'];
                  if (sub.amount !== undefined && sub.amount !== null && !Number.isNaN(Number(sub.amount))) {
                    const showSymbol = sub.showCurrencySymbol !== false;
                    const symbol = showSymbol ? (getSymbolFromCurrency(sub.currency || 'USD') || '') : '';
                    const amount = `${symbol}${Number(sub.amount).toLocaleString()}`;
                    tooltipParts.push(sub.currency ? `${amount} ${sub.currency}` : amount);
                  }
                  if (sub.account) {
                    tooltipParts.push(sub.account);
                  }
                  const tooltip = tooltipParts.join(' · ');
                  return (
                    <span
                      key={`${sub.id}-${index}`}
                      className={styles.subscriptionBadge}
                      style={{ color: sub.color || '#fff', borderColor: sub.color || '#fff' }}
                      data-label={tooltip}
                      aria-label={tooltip}
                    >
                      <SubscriptionIcon
                        icon={sub.icon}
                        name={sub.name}
                        className={styles.subscriptionIcon}
                      />
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default CalendarGrid; 
