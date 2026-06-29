import React, { useMemo, useState, useEffect } from 'react';

const formatRp = (num) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(num);
};

const formatPct = (num) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  }).format(num);
};

const ReportTable = ({ data, categoryTitle }) => {
  const [itemsPerPage, setItemsPerPage] = useState(50);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [data]);

  const totalPages = Math.ceil((data?.length || 0) / itemsPerPage);

  const currentDataSlice = useMemo(() => {
    if (!data) return [];
    const startIndex = (currentPage - 1) * itemsPerPage;
    return data.slice(startIndex, startIndex + itemsPerPage);
  }, [data, currentPage, itemsPerPage]);

  const tableRows = useMemo(() => {
    const rows = [];
    let i = 0;
    while (i < currentDataSlice.length) {
      const currentInvoice = currentDataSlice[i].noDpack;
      let j = i;
      while (j < currentDataSlice.length && currentDataSlice[j].noDpack === currentInvoice) {
        j++;
      }
      const span = j - i;
      for (let k = i; k < j; k++) {
        rows.push({
          ...currentDataSlice[k],
          showPerInv: k === i,
          rowSpan: span
        });
      }
      i = j;
    }
    return rows;
  }, [currentDataSlice]);

  if (!data || data.length === 0) return <p className="text-gray-500 text-center py-8">Tidak ada data {categoryTitle}</p>;

  return (
    <div className="animate-in fade-in duration-500">
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-sm font-bold text-gray-800">Data {categoryTitle}</h3>
        <div className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-[10px] font-bold border border-blue-100 uppercase tracking-wider">
          Total: {data.length} Baris
        </div>
      </div>

      {/* TINGGI FIXED & SCROLLABLE & STICKY HEADER */}
      <div className="max-h-[calc(100vh-220px)] overflow-auto rounded-lg border border-gray-200 shadow-sm bg-white pb-2 relative">
        <table className="w-max min-w-full border-collapse text-right text-xs">
          <thead className="sticky top-0 z-20 shadow-sm ring-1 ring-gray-200">
            <tr className="bg-gray-100 border-b border-gray-300">
              <th colSpan="7" className="p-1.5 text-center font-bold text-gray-700 uppercase tracking-wider border-r border-gray-300 bg-gray-100">INFO BARANG</th>
              <th colSpan="4" className="p-1.5 text-center font-bold text-yellow-800 border-r border-gray-300 bg-yellow-100">SEBELUM PPN</th>
              <th colSpan="3" className="p-1.5 text-center font-bold text-orange-800 border-r border-gray-300 bg-orange-100">HARGA BELI SPESIAL + PPN</th>
              <th className="p-1.5 text-center font-bold text-amber-800 border-r border-gray-300 bg-amber-100">HED</th>
              <th colSpan="2" className="p-1.5 text-center font-bold text-lime-800 border-r border-gray-300 bg-lime-100">HARGA NORMAL</th>
              <th colSpan="2" className="p-1.5 text-center font-bold text-slate-800 border-r border-gray-300 bg-slate-200">HARGA SPESIAL</th>
              <th colSpan="2" className="p-1.5 text-center font-bold text-green-800 bg-green-100">SELISIH</th>
            </tr>
            <tr className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-200 shadow-sm">
              {/* Info Barang */}
              <th className="px-2 py-1.5 border-r border-gray-200 text-center bg-gray-50">TGL INV</th>
              <th className="px-2 py-1.5 border-r border-gray-200 text-center bg-gray-50">NOMOR DPACK</th>
              <th className="px-2 py-1.5 border-r border-gray-200 text-center bg-gray-50">NOMOR URUT IS</th>
              <th className="px-2 py-1.5 border-r border-gray-200 text-center bg-gray-50">TGL INPUT IS</th>
              <th className="px-2 py-1.5 border-r border-gray-200 text-center bg-gray-50">Part No</th>
              <th className="px-2 py-1.5 border-r border-gray-200 text-center bg-gray-50">Part Name</th>
              <th className="px-2 py-1.5 border-r border-gray-300 text-center bg-gray-50">QTY</th>
              
              {/* Sebelum PPN */}
              <th className="px-3 py-2 border-r border-gray-200 bg-yellow-50 text-center">HARGA BELI SPESIAL SBLM PPN</th>
              <th className="px-3 py-2 border-r border-gray-200 bg-yellow-50 text-center">HARGA BELI NORMAL SBLM PPN</th>
              <th className="px-3 py-2 border-r border-gray-200 bg-yellow-50 text-center">SELISIH HARGA RP SEBELUM PPN</th>
              <th className="px-3 py-2 border-r border-gray-300 bg-yellow-50 text-center">TOTAL SELISIH RP</th>

              {/* Spesial + PPN */}
              <th className="px-3 py-2 border-r border-gray-200 bg-orange-50 text-center">{categoryTitle.includes('SPARE PART') ? 'HARGA SPESIAL PER PCS' : 'HARGA SPESIAL PER BOTOL'}</th>
              <th className="px-3 py-2 border-r border-gray-200 bg-orange-50 text-center">PER LINE</th>
              <th className="px-3 py-2 border-r border-gray-300 bg-orange-50 text-center">PER INV</th>

              {/* HED */}
              <th className="px-3 py-2 border-r border-gray-300 bg-amber-50 text-center">HED Mei-Des 2025</th>

              {/* Harga Normal */}
              <th className="px-3 py-2 border-r border-gray-200 bg-lime-50 text-center">DISCOUNT %</th>
              <th className="px-3 py-2 border-r border-gray-300 bg-lime-50 text-center">DISCOUNT RUPIAH</th>

              {/* Harga Spesial */}
              <th className="px-3 py-2 border-r border-gray-200 bg-slate-100 text-center">DISCOUNT %</th>
              <th className="px-3 py-2 border-r border-gray-300 bg-slate-100 text-center">DISCOUNT RUPIAH</th>

              {/* Selisih */}
              <th className="px-3 py-2 border-r border-gray-200 bg-green-50 text-center">DISCOUNT %</th>
              <th className="px-3 py-2 bg-green-50 text-center">HARGA RUPIAH</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-gray-700">
            {tableRows.map((row, idx) => (
              <tr key={idx} className="hover:bg-blue-50/50 transition-colors">
                <td className="px-3 py-2 whitespace-nowrap border-r border-gray-100">{row.tglInv}</td>
                <td className="px-3 py-2 whitespace-nowrap border-r border-gray-100 font-medium text-gray-900">{row.noDpack}</td>
                <td className="px-3 py-2 whitespace-nowrap border-r border-gray-100">{row.noUrutIs}</td>
                <td className="px-3 py-2 whitespace-nowrap border-r border-gray-100">{row.tglInputIs}</td>
                <td className="px-3 py-2 whitespace-nowrap border-r border-gray-100">{row.partNo}</td>
                <td className="px-3 py-2 whitespace-nowrap border-r border-gray-100 text-left max-w-xs truncate" title={row.partName}>{row.partName}</td>
                <td className="px-3 py-2 whitespace-nowrap border-r border-gray-300 text-center font-medium">{row.qty}</td>

                <td className="px-3 py-2 whitespace-nowrap border-r border-gray-100 bg-yellow-50/30">{formatRp(row.hargaSpesialSblmPPN)}</td>
                <td className="px-3 py-2 whitespace-nowrap border-r border-gray-100 bg-yellow-50/30">{formatRp(row.hargaNormalSblmPPN)}</td>
                <td className="px-3 py-2 whitespace-nowrap border-r border-gray-100 bg-yellow-50/30 text-red-600">{formatRp(row.selisihSblmPPN)}</td>
                <td className="px-3 py-2 whitespace-nowrap border-r border-gray-300 bg-yellow-50/30 font-bold">{formatRp(row.totalSelisih)}</td>

                <td className="px-3 py-2 whitespace-nowrap border-r border-gray-100 bg-orange-50/30">{formatRp(row.hargaSpesialPerBotol)}</td>
                <td className="px-3 py-2 whitespace-nowrap border-r border-gray-100 bg-orange-50/30">{formatRp(row.perLine)}</td>
                
                {row.showPerInv && (
                  <td className="px-3 py-2 whitespace-nowrap border-r border-gray-300 bg-orange-100/50 font-bold align-middle border-b border-gray-200" rowSpan={row.rowSpan}>
                    {formatRp(row.perInv)}
                  </td>
                )}

                <td className="px-3 py-2 whitespace-nowrap border-r border-gray-300 bg-amber-50/30">{formatRp(row.hed)}</td>

                <td className="px-3 py-2 whitespace-nowrap border-r border-gray-100 bg-lime-50/30">{formatPct(row.discountNormalPct)}</td>
                <td className="px-3 py-2 whitespace-nowrap border-r border-gray-300 bg-lime-50/30">{formatRp(row.discountNormalRp)}</td>

                <td className="px-3 py-2 whitespace-nowrap border-r border-gray-100 bg-slate-50/50">{formatPct(row.discountSpesialPct)}</td>
                <td className="px-3 py-2 whitespace-nowrap border-r border-gray-300 bg-slate-50/50">{formatRp(row.discountSpesialRp)}</td>

                <td className="px-3 py-2 whitespace-nowrap border-r border-gray-100 bg-green-50/30 font-semibold">{formatPct(row.selisihDiscountPct)}</td>
                <td className="px-3 py-2 whitespace-nowrap bg-green-100/40 text-green-700 font-bold">{formatRp(row.selisihDiscountRp)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-center mt-4 bg-gray-50 p-4 rounded-xl border border-gray-200 gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <button 
            className="px-3 py-1.5 bg-white border border-gray-300 text-gray-700 text-xs font-medium rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(p => p - 1)}
          >
            &larr; Prev
          </button>
          <span className="text-xs font-medium text-gray-600">
            Page {currentPage} of {totalPages}
          </span>
          <button 
            className="px-3 py-1.5 bg-white border border-gray-300 text-gray-700 text-xs font-medium rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            disabled={currentPage === totalPages || totalPages === 0}
            onClick={() => setCurrentPage(p => p + 1)}
          >
            Next &rarr;
          </button>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500 font-medium">Tampilkan:</span>
          <select 
            className="px-2 py-1.5 text-xs bg-white border border-gray-300 rounded shadow-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-gray-700 cursor-pointer"
            value={itemsPerPage} 
            onChange={(e) => setItemsPerPage(Number(e.target.value))}
          >
            <option value={50}>50 Baris</option>
            <option value={100}>100 Baris</option>
            <option value={300}>300 Baris</option>
          </select>
        </div>
      </div>
    </div>
  );
};

export default ReportTable;
