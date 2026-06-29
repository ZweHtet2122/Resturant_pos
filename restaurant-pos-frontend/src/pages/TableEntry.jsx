import React, { useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { guestAPI } from '../services/api';
import toast from 'react-hot-toast';

const TableEntry = () => {
  const { tableId } = useParams();
  const navigate = useNavigate();
  const scanLock = useRef(false);

  useEffect(() => {
    if (!tableId || scanLock.current) return;
    scanLock.current = true;

    const process = async () => {
      let tableNumber = `Table ${tableId}`;
      try {
        const res = await guestAPI.getTable(tableId);
        tableNumber = res.data.tableNumber;
      } catch (err) {}
      // Fire-and-forget scan notification
      guestAPI.scanTable(tableId).catch(() => {});
      navigate(`/guest/login?table=${tableId}&tableNumber=${encodeURIComponent(tableNumber)}`, { replace: true });
    };
    process();
  }, [tableId, navigate]);

  return null;
};

export default TableEntry;