'use client';

import React, { useState } from 'react';
import { X, Car, Clock, MapPin, Users, CheckCircle2, ChevronRight, Compass } from 'lucide-react';
import { RESORT_TRANSPORT_CATALOG, TransportOption } from '@/lib/data/catalog';

interface TransportServicesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitBooking: (bookingSummary: string) => void;
}

export default function TransportServicesModal({ isOpen, onClose, onSubmitBooking }: TransportServicesModalProps) {
  const [selectedOption, setSelectedOption] = useState<TransportOption>(RESORT_TRANSPORT_CATALOG[0]);
  const [destination, setDestination] = useState<string>('Goa International Airport (GOI)');
  const [pickupTime, setPickupTime] = useState<string>('Tomorrow at 10:00 AM');
  const [passengers, setPassengers] = useState<number>(2);

  if (!isOpen) return null;

  const handleBooking = () => {
    let summaryText = `I would like to book transportation:\n`;
    summaryText += `- Service: ${selectedOption.category} (${selectedOption.vehicleOption})\n`;
    summaryText += `- Rate: ${selectedOption.priceText}\n`;
    summaryText += `- Destination / Details: ${destination}\n`;
    summaryText += `- Requested Time: ${pickupTime}\n`;
    summaryText += `- Passengers: ${passengers} person(s)`;

    onSubmitBooking(summaryText);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-3 sm:p-6 transition-all duration-300 animate-in fade-in">
      <div className="relative w-full max-w-4xl h-[85vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden font-sans">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-cyan-950/20 via-slate-900 to-slate-900 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-600 dark:text-cyan-400">
              <Car className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                Travel Desk & Transportation Catalog
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Pre-book luxury transfers, island sightseeing, self-drive rentals, & beach buggies (Prices in ₹ INR)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left Column: Vehicle Cards Selection */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Select Vehicle Service Option
            </h3>
            {RESORT_TRANSPORT_CATALOG.map((opt) => {
              const isSelected = selectedOption.id === opt.id;
              return (
                <div
                  key={opt.id}
                  onClick={() => setSelectedOption(opt)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-cyan-950/20 border-cyan-500 dark:border-cyan-500 shadow-md shadow-cyan-500/10 ring-1 ring-cyan-500'
                      : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-cyan-500/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div>
                      <span className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
                        {opt.category}
                      </span>
                      <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                        {opt.vehicleOption}
                      </h4>
                    </div>
                    <span className="font-extrabold text-cyan-600 dark:text-cyan-400 text-sm whitespace-nowrap">
                      {opt.priceText}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {opt.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Right Column: Booking Details Form */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80 flex flex-col justify-between">
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Compass className="h-4 w-4 text-cyan-500" />
                Booking Trip Details
              </h3>

              {/* Selected Vehicle Info Badge */}
              <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-400">Selected Transport:</div>
                <div className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                  {selectedOption.category} - {selectedOption.vehicleOption}
                </div>
                <div className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 mt-1">
                  Rate: {selectedOption.priceText}
                </div>
              </div>

              {/* Destination Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-cyan-500" />
                  Destination / Pickup Location
                </label>
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="Airport, Railway Station, Beach Club, Fort, Market..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              {/* Pickup Time */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-cyan-500" />
                  Requested Pickup Time
                </label>
                <input
                  type="text"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  placeholder="e.g. Today at 4:00 PM, Tomorrow 10 AM..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              {/* Passenger Count */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-cyan-500" />
                  Number of Passengers
                </label>
                <select
                  value={passengers}
                  onChange={(e) => setPassengers(parseInt(e.target.value, 10))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  <option value={1}>1 Passenger</option>
                  <option value={2}>2 Passengers</option>
                  <option value={3}>3 Passengers</option>
                  <option value={4}>4 Passengers</option>
                  <option value={5}>5 Passengers</option>
                  <option value={6}>6 Passengers</option>
                </select>
              </div>
            </div>

            {/* Confirm Button */}
            <button
              onClick={handleBooking}
              className="mt-6 w-full py-3 rounded-2xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-cyan-600/25 transition-all"
            >
              Confirm Transport Booking ({selectedOption.priceText})
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
