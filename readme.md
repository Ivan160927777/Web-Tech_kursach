# Платформа дистанционного обучения с управлением курсами и оцениванием (мини‐LMS «Учись, не болей»).
## Стандартный запуск

### Тесты 
Для запуска тестов необходимо выполнить: npm test

Команда запускает клиентские тесты с использованием Vitest и Testing Library.
Для запуска серверных интеграционных тестов: npm run test:api

Команда подготавливает отдельную тестовую базу данных SQLite, применяет миграции и запускает проверки API с использованием Jest и Supertest.
Проверка качества исходного кода выполняется командой: npm run lint
Сборка клиентской части: npm run build
### Подготовка к запуску

Установить зависимости:
```
npm install
```
Применить миграцию БД:
```
npx prisma migrate deploy
```

Обновить клиент призма:
```
npx prisma generate
```
Заполнить БД тестовыми данными:
```
npm run db:seed
```

### Запуск

Запустить сервер:
```
npm start
```
Во втором терминале запустить интерфейс:
```
npm run dev
```

## Запуск с применением docker
Сборка образов
```
docker compose up --build -d
```

Заполение БД тестовыми данными:
```
docker compose exec api npx prisma db seed
```
Доступно по адресу http://localhost:8080
## Запуск с применением Kubernetess

Собрать образы:
```
docker build -f Dockerfile.api -t mini-lms-api:latest .
docker build -f Dockerfile.frontend -t mini-lms-frontend:latest .
```
Создать кластер:
```
kind create cluster --name mini-lms
```
Добавить образы в kind:
```
kind load docker-image mini-lms-api:latest --name mini-lms
kind load docker-image mini-lms-frontend:latest --name mini-lms
```

Создать namespace:
```
kubectl create namespace mini-lms
```

Применить манифесты:
```
kubectl apply -f k8s/configmap.yaml -n mini-lms
kubectl apply -f k8s/secret.yaml -n mini-lms
kubectl apply -f k8s/pvc.yaml -n mini-lms
kubectl apply -f k8s/api-deployment.yaml -n mini-lms
kubectl apply -f k8s/api-service.yaml -n mini-lms
kubectl apply -f k8s/frontend-deployment.yaml -n mini-lms
kubectl apply -f k8s/frontend-service.yaml -n mini-lms
kubectl apply -f k8s/ingress.yaml -n mini-lms
```

Проверка состояния ресурсов:
```
kubectl get pods -n mini-lms
kubectl get deployments -n mini-lms
kubectl get services -n mini-lms
kubectl get pvc -n mini-lms
kubectl get ingress -n mini-lms
```

Просмотр журнала сервера: kubectl logs deployment/mini-lms-api -n mini-lms
Перенаправление порта для демонстрации без Ingress:
```
kubectl port-forward service/mini-lms-frontend 8080:80 -n mini-lms
```
Доступно по http://localhost:8080

