import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../services/api.js";
import { AuthContext } from "./contexts.js";

export const AuthProvider = ({ children }) => {
  const [customer, setCustomer] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [customerLoading, setCustomerLoading] = useState(true);
  const [adminLoading, setAdminLoading] = useState(true);

  const refreshCustomer = useCallback(async () => {
    setCustomerLoading(true);
    try {
      const res = await api.getCustomerMe();
      setCustomer(res.data?.customer || null);
      return res.data?.customer || null;
    } catch {
      setCustomer(null);
      return null;
    } finally {
      setCustomerLoading(false);
    }
  }, []);

  const refreshAdmin = useCallback(async () => {
    setAdminLoading(true);
    try {
      const res = await api.getAdminMe();
      setAdmin(res.data?.admin || null);
      return res.data?.admin || null;
    } catch {
      setAdmin(null);
      return null;
    } finally {
      setAdminLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .getCustomerMe()
      .then((res) => {
        if (active) setCustomer(res.data?.customer || null);
      })
      .catch(() => {
        if (active) setCustomer(null);
      })
      .finally(() => {
        if (active) setCustomerLoading(false);
      });

    api
      .getAdminMe()
      .then((res) => {
        if (active) setAdmin(res.data?.admin || null);
      })
      .catch(() => {
        if (active) setAdmin(null);
      })
      .finally(() => {
        if (active) setAdminLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const registerCustomer = useCallback(async (payload) => {
    const res = await api.registerCustomer(payload);
    return res.data;
  }, []);

  const verifyRegistrationOtp = useCallback(async ({ email, otp }) => {
    const res = await api.verifyRegistrationOtp(email, otp);
    setCustomer(res.data.customer);
    return res.data.customer;
  }, []);

  const loginCustomer = useCallback(async (payload) => {
    const res = await api.loginCustomer(payload);
    setCustomer(res.data.customer);
    return res.data.customer;
  }, []);

  const loginWithGoogle = useCallback(async (credential) => {
    const res = await api.loginWithGoogle(credential);
    setCustomer(res.data.customer);
    return res.data.customer;
  }, []);

  const logoutCustomer = useCallback(async () => {
    try {
      await api.logoutCustomer();
    } finally {
      setCustomer(null);
    }
  }, []);

  const loginAdmin = useCallback(async (payload) => {
    const res = await api.loginAdmin(payload);
    setAdmin(res.data.admin);
    return res.data.admin;
  }, []);

  const logoutAdmin = useCallback(async () => {
    try {
      await api.logoutAdmin();
    } finally {
      setAdmin(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      customer,
      admin,
      customerLoading,
      adminLoading,
      setCustomer,
      refreshCustomer,
      refreshAdmin,
      registerCustomer,
      verifyRegistrationOtp,
      loginCustomer,
      loginWithGoogle,
      logoutCustomer,
      loginAdmin,
      logoutAdmin,
    }),
    [
      customer,
      admin,
      customerLoading,
      adminLoading,
      refreshCustomer,
      refreshAdmin,
      registerCustomer,
      verifyRegistrationOtp,
      loginCustomer,
      loginWithGoogle,
      logoutCustomer,
      loginAdmin,
      logoutAdmin,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
