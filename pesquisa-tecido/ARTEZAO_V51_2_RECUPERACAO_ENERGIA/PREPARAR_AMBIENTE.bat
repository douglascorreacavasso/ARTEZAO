@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0"
set "PYV=.venv\Scripts\python.exe"
set "PIP_DISABLE_PIP_VERSION_CHECK=1"
set "PYTHONNOUSERSITE=1"
set "PYTHONPATH="
set "PYTHONHOME="
echo ARTEZAO V51.1 - Preparacao segura do ambiente
if not exist "%PYV%" goto rebuild
rem Se as dependencias ja funcionam, nao tocar no pip.
"%PYV%" -c "import torch,numpy,PIL; assert torch.version.cuda is not None" >nul 2>&1
if not errorlevel 1 goto check
"%PYV%" -m pip --version >nul 2>&1
if errorlevel 1 goto rebuild
"%PYV%" -m pip help install >nul 2>&1
if errorlevel 1 goto rebuild
goto deps
:rebuild
if not exist ".venv" goto findpython
echo Ambiente virtual incompleto ou pip danificado. Preservando o ambiente antigo...
ren ".venv" ".venv_backup_%RANDOM%_%RANDOM%"
if errorlevel 1 goto locked
:findpython
where py >nul 2>&1
if not errorlevel 1 (
  py -3.12 -c "import sys; assert sys.maxsize.bit_length() == 63" >nul 2>&1
  if not errorlevel 1 goto launcher
)
if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" goto direct
where winget >nul 2>&1
if errorlevel 1 goto nopy
echo Instalando Python 3.12 x64 por winget...
winget install --id Python.Python.3.12 -e --scope user --accept-package-agreements --accept-source-agreements
if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" goto direct
where py >nul 2>&1
if not errorlevel 1 (
  py -3.12 -c "import sys; assert sys.maxsize.bit_length() == 63" >nul 2>&1
  if not errorlevel 1 goto launcher
)
goto nopy
:launcher
py -3.12 -m venv ".venv"
if errorlevel 1 goto fail
goto verify_pip
:direct
"%LOCALAPPDATA%\Programs\Python\Python312\python.exe" -c "import sys; assert sys.maxsize.bit_length() == 63"
if errorlevel 1 goto nopy
"%LOCALAPPDATA%\Programs\Python\Python312\python.exe" -m venv ".venv"
if errorlevel 1 goto fail
:verify_pip
"%PYV%" -m pip --version
if errorlevel 1 goto fail
:deps
rem Nao atualizar o proprio pip: usar a versao fornecida pelo venv.
echo Instalando dependencias CUDA somente quando necessario...
"%PYV%" -m pip install torch==2.7.1 --index-url https://download.pytorch.org/whl/cu128
if errorlevel 1 goto fail
"%PYV%" -m pip install "numpy>=1.26,<3" "Pillow>=10,<13"
if errorlevel 1 goto fail
:check
"%PYV%" -c "import torch,numpy,PIL; assert torch.cuda.is_available(), 'CUDA indisponivel: verifique GPU NVIDIA e driver'; print(torch.cuda.get_device_name(0)); x=torch.ones(8,device='cuda'); print('CUDA OK:', x.sum().item())"
if errorlevel 1 goto fail
exit /b 0
:locked
echo Nao foi possivel renomear .venv. Feche outros BATs, Python e editores que usam essa pasta.
echo Se persistir, reinicie o Windows e execute novamente. Nenhum checkpoint foi apagado.
goto fail
:nopy
echo Instale Python 3.12 x64 em https://www.python.org/downloads/ e execute novamente.
:fail
echo Falha no preparo. Confira a mensagem acima; nao sera usado CPU silenciosamente.
exit /b 1
