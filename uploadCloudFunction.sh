${installPath} cloud functions deploy --e ${envId} --n getProfile --r --project ${projectPath}
${installPath} cloud functions deploy --e ${envId} --n syncWeRunData --r --project ${projectPath}
${installPath} cloud functions deploy --e ${envId} --n cultivateToday --r --project ${projectPath}
${installPath} cloud functions deploy --e ${envId} --n getRecentLogs --r --project ${projectPath}
${installPath} cloud functions deploy --e ${envId} --n getWeeklyLeaderboard --r --project ${projectPath}
${installPath} cloud functions deploy --e ${envId} --n updateProfilePreference --r --project ${projectPath}
${installPath} cloud functions deploy --e ${envId} --n trackEvent --r --project ${projectPath}
