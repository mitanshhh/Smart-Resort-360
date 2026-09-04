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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 backdrop-blur-sm p-3 sm:p-6 transition-all duration-300 animate-in fade-in">
      <div className="relative w-full max-w-4xl h-[85vh] flex flex-col bg-[#F2EFE9] border border-white rounded-3xl shadow-2xl overflow-hidden font-sans">
        {/* Header */}
        <div className="px-6 py-5 border-b border-gray-200 bg-white flex items-center justify-between shadow-sm z-10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[#F2EFE9] text-primary flex items-center justify-center shadow-inner">
              <Car className="h-6 w-6" strokeWidth={1.5} />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 font-display tracking-tight">
                Travel Desk & Transportation Catalog
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 font-medium">
                Pre-book luxury transfers, island sightseeing, self-drive rentals, & beach buggies (Prices in ₹ INR)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2.5 rounded-2xl bg-[#F2EFE9] text-gray-500 hover:text-gray-900 hover:bg-gray-200 transition-colors shadow-inner"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#F2EFE9]">
          {/* Left Column: Vehicle Cards Selection */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2 px-1">
              Select Vehicle Service Option
            </h3>
            {RESORT_TRANSPORT_CATALOG.map((opt) => {
              const isSelected = selectedOption.id === opt.id;
              return (
                <div
                  key={opt.id}
                  onClick={() => setSelectedOption(opt)}
                  className={`p-5 rounded-3xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-white border-primary shadow-[0_4px_14px_rgba(212,175,55,0.2)] ring-1 ring-primary'
                      : 'bg-white border-gray-100 hover:border-primary/50 shadow-soft hover:shadow-md'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <span className="text-[10px] font-bold text-primary uppercase tracking-widest">
                        {opt.category}
                      </span>
                      <h4 className="font-bold text-gray-900 font-display text-sm sm:text-base mt-0.5">
                        {opt.vehicleOption}
                      </h4>
                    </div>
                    <span className="font-extrabold text-primary text-base whitespace-nowrap">
                      {opt.priceText}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 font-medium leading-relaxed">
                    {opt.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Right Column: Booking Details Form */}
          <div className="p-6 rounded-3xl bg-white border border-gray-100 shadow-soft flex flex-col justify-between sticky top-0 h-max">
            <div className="space-y-5">
              <h3 className="text-base font-bold text-gray-900 font-display flex items-center gap-2">
                <Compass className="h-5 w-5 text-primary" strokeWidth={2} />
                Booking Trip Details
              </h3>

              {/* Selected Vehicle Info Badge */}
              <div className="p-4 rounded-2xl bg-[#F2EFE9] border-none shadow-inner">
                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Selected Transport:</div>
                <div className="font-bold text-gray-900 text-sm mt-1">
                  {selectedOption.category} - {selectedOption.vehicleOption}
                </div>
                <div className="text-xs font-extrabold text-primary mt-1.5">
                  Rate: {selectedOption.priceText}
                </div>
              </div>

              {/* Destination Input */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold uppercase tracking-widest text-gray-500 flex items-center gap-1.5 pl-1">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  Destination / Pickup Location
                </label>
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="Airport, Railway Station, Beach Club, Fort, Market..."
                  className="w-full px-4 py-3 rounded-xl bg-[#F2EFE9] border-none text-gray-900 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-primary shadow-inner placeholder-gray-400"
                />
              </div>

              {/* Pickup Time */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold uppercase tracking-widest text-gray-500 flex items-center gap-1.5 pl-1">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  Requested Pickup Time
                </label>
                <input
                  type="text"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  placeholder="e.g. Today at 4:00 PM, Tomorrow 10 AM..."
                  className="w-full px-4 py-3 rounded-xl bg-[#F2EFE9] border-none text-gray-900 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-primary shadow-inner placeholder-gray-400"
                />
              </div>

              {/* Passenger Count */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold uppercase tracking-widest text-gray-500 flex items-center gap-1.5 pl-1">
                  <Users className="h-3.5 w-3.5 text-primary" />
                  Number of Passengers
                </label>
                <select
                  value={passengers}
                  onChange={(e) => setPassengers(parseInt(e.target.value, 10))}
                  className="w-full px-4 py-3 rounded-xl bg-[#F2EFE9] border-none text-gray-900 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-primary shadow-inner cursor-pointer"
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
              className="mt-8 w-full py-4 rounded-full bg-primary hover:bg-primary/90 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(212,175,55,0.3)] transition-transform active:scale-95"
            >
              Confirm Transport Booking ({selectedOption.priceText})
              <ChevronRight className="h-5 w-5" strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
