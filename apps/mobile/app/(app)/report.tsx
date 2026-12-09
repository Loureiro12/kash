import { Redirect, useLocalSearchParams } from 'expo-router';
import React from 'react';

/** o Relatório virou a aba Análise: links antigos (notificações, `?periodo=`) caem nela */
export default function ReportRedirect() {
  const { periodo } = useLocalSearchParams<{ periodo?: string }>();
  return <Redirect href={periodo ? { pathname: '/analysis', params: { periodo } } : '/analysis'} />;
}
