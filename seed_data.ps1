# BookStore Seed Script – adds sample data to ALL services
# Run from: bookstore-microservice directory
# Usage: .\seed_data.ps1

$BASE = "http://localhost:8000"
$AUTH_USER = if ($env:SEED_AUTH_USER) { $env:SEED_AUTH_USER } else { "admin" }
$AUTH_PASS = if ($env:SEED_AUTH_PASS) { $env:SEED_AUTH_PASS } else { "admin123" }

try {
    $auth = Invoke-RestMethod -Method POST -Uri "$BASE/auth/login/" `
        -ContentType "application/json" `
        -Body (@{ username = $AUTH_USER; password = $AUTH_PASS } | ConvertTo-Json) -ErrorAction Stop
    $GLOBAL:Headers = @{ Authorization = "Bearer $($auth.access)" }
    Write-Host "  AUTH OK ($AUTH_USER)" -ForegroundColor Green
} catch {
    Write-Host "  AUTH FAIL: $_" -ForegroundColor Red
    exit 1
}

function Post($path, $body) {
    try {
        $r = Invoke-RestMethod -Method POST -Uri "$BASE$path" `
            -Headers $GLOBAL:Headers `
            -ContentType "application/json" `
            -Body ($body | ConvertTo-Json -Depth 5) -ErrorAction Stop
        return $r
    } catch {
        Write-Host "  ERR $path : $_" -ForegroundColor Red
        return $null
    }
}

Write-Host "`n============ BookStore Data Seeder ============" -ForegroundColor Cyan

# 1. CATEGORIES
Write-Host "`n[1/8] Categories..." -ForegroundColor Yellow
$c1 = Post "/catalog/categories/" @{name="Lap Trinh"; description="Sach cong nghe thong tin va lap trinh"}
$c2 = Post "/catalog/categories/" @{name="Kinh Te"; description="Sach kinh te quan tri kinh doanh"}
$c3 = Post "/catalog/categories/" @{name="Ky Nang Song"; description="Sach phat trien ban than"}
$c4 = Post "/catalog/categories/" @{name="Van Hoc"; description="Truyen ngan tieu thuyet"}
Write-Host "  OK: $($c1.id) $($c2.id) $($c3.id) $($c4.id)" -ForegroundColor Green

# 2. BOOKS
Write-Host "`n[2/8] Books..." -ForegroundColor Yellow
$b1 = Post "/book/books/" @{title="Clean Code"; author="Robert C. Martin"; price=250000; category_id=$c1.id; stock=20; description="Viet code sach va chuyen nghiep"}
$b2 = Post "/book/books/" @{title="Python Crash Course"; author="Eric Matthes"; price=180000; category_id=$c1.id; stock=15; description="Hoc Python tu dau"}
$b3 = Post "/book/books/" @{title="Design Patterns"; author="Gang of Four"; price=320000; category_id=$c1.id; stock=10; description="Mau thiet ke phan mem"}
$b4 = Post "/book/books/" @{title="Dac Nhan Tam"; author="Dale Carnegie"; price=120000; category_id=$c3.id; stock=30; description="Nghe thuat thu phuc long nguoi"}
$b5 = Post "/book/books/" @{title="Nghi Giau Lam Giau"; author="Napoleon Hill"; price=150000; category_id=$c2.id; stock=25; description="Tu duy thanh cong"}
$b6 = Post "/book/books/" @{title="The Pragmatic Programmer"; author="Hunt & Thomas"; price=290000; category_id=$c1.id; stock=12; description="Lap trinh vien thuc dung"}
$b7 = Post "/book/books/" @{title="Atomic Habits"; author="James Clear"; price=165000; category_id=$c3.id; stock=35; description="Thay doi thoi quen nho de thanh cong lon"}
$b8 = Post "/book/books/" @{title="Tat Den Gia Bao Nhieu"; author="Nguyen Nhat Anh"; price=95000; category_id=$c4.id; stock=40; description="Truyen ngan hay"}
Write-Host "  OK: $($b1.id) $($b2.id) $($b3.id) $($b4.id) $($b5.id) $($b6.id) $($b7.id) $($b8.id)" -ForegroundColor Green

# 3. STAFF
Write-Host "`n[3/8] Staff..." -ForegroundColor Yellow
$s1 = Post "/staff/staff/" @{name="Pham Quoc Dat"; email="quocdat@bookstore.vn"; phone="0911000001"; role="cashier"; department="Sales"}
$s2 = Post "/staff/staff/" @{name="Hoang Thi Em"; email="thiem@bookstore.vn"; phone="0911000002"; role="warehouse"; department="Warehouse"}
$s3 = Post "/staff/staff/" @{name="Nguyen Duy Phuc"; email="duyphuc@bookstore.vn"; phone="0911000003"; role="support"; department="Support"}
Write-Host "  OK: $($s1.id) $($s2.id) $($s3.id)" -ForegroundColor Green

# 4. MANAGERS
Write-Host "`n[4/8] Managers..." -ForegroundColor Yellow
$m1 = Post "/manager/managers/" @{name="Vo Thanh Giang"; email="thanhgiang@bookstore.vn"; department="Management"; phone="0922000001"}
$m2 = Post "/manager/managers/" @{name="Tran Kim Hoa"; email="kimhoa@bookstore.vn"; department="Operations"; phone="0922000002"}
Write-Host "  OK: $($m1.id) $($m2.id)" -ForegroundColor Green

# 5. CUSTOMERS (creates carts automatically)
Write-Host "`n[5/8] Customers..." -ForegroundColor Yellow
$cu1 = Post "/customer/customers/" @{name="Nguyen Van An"; email="vanan@gmail.com"; address="123 Le Loi, Ha Noi"; phone="0901111111"}
$cu2 = Post "/customer/customers/" @{name="Tran Thi Bich"; email="thibich@gmail.com"; address="456 Nguyen Hue, TP.HCM"; phone="0902222222"}
$cu3 = Post "/customer/customers/" @{name="Le Minh Cuong"; email="minhcuong@gmail.com"; address="789 Tran Phu, Da Nang"; phone="0903333333"}
$cu4 = Post "/customer/customers/" @{name="Pham Thi Dao"; email="thidao@gmail.com"; address="10 Bach Dang, Hai Phong"; phone="0904444444"}
Write-Host "  OK: $($cu1.id) $($cu2.id) $($cu3.id) $($cu4.id)" -ForegroundColor Green

# 6. ORDERS (triggers payment + shipment auto-creation)
Write-Host "`n[6/8] Orders..." -ForegroundColor Yellow
$o1 = Post "/order/orders/" @{
    customer_id=$cu1.id; total_price=430000; shipping_address="123 Le Loi, Ha Noi"; status="pending"
    items=@(@{book_id=$b1.id; quantity=1; book_title="Clean Code"; price=250000}, @{book_id=$b2.id; quantity=1; book_title="Python Crash Course"; price=180000})
}
$o2 = Post "/order/orders/" @{
    customer_id=$cu2.id; total_price=285000; shipping_address="456 Nguyen Hue, TP.HCM"; status="confirmed"
    items=@(@{book_id=$b4.id; quantity=1; book_title="Dac Nhan Tam"; price=120000}, @{book_id=$b7.id; quantity=1; book_title="Atomic Habits"; price=165000})
}
$o3 = Post "/order/orders/" @{
    customer_id=$cu3.id; total_price=320000; shipping_address="789 Tran Phu, Da Nang"; status="delivered"
    items=@(@{book_id=$b3.id; quantity=1; book_title="Design Patterns"; price=320000})
}
$o4 = Post "/order/orders/" @{
    customer_id=$cu4.id; total_price=245000; shipping_address="10 Bach Dang, Hai Phong"; status="shipped"
    items=@(@{book_id=$b5.id; quantity=1; book_title="Nghi Giau Lam Giau"; price=150000}, @{book_id=$b8.id; quantity=1; book_title="Tat Den Gia Bao Nhieu"; price=95000})
}
Write-Host "  OK: $($o1.id) $($o2.id) $($o3.id) $($o4.id)" -ForegroundColor Green

# 7. COMMENTS & RATINGS
Write-Host "`n[7/8] Comments & Ratings..." -ForegroundColor Yellow
Post "/comment/comments/" @{book_id=$b1.id; customer_id=$cu1.id; content="Sach rat hay, giup toi viet code tot hon!"}
Post "/comment/comments/" @{book_id=$b4.id; customer_id=$cu2.id; content="Cuon sach thay doi cach toi nhin nhan con nguoi"}
Post "/comment/comments/" @{book_id=$b2.id; customer_id=$cu3.id; content="De hieu, phu hop cho nguoi moi bat dau"}
Post "/comment/ratings/" @{book_id=$b1.id; customer_id=$cu1.id; stars=5}
Post "/comment/ratings/" @{book_id=$b4.id; customer_id=$cu2.id; stars=5}
Post "/comment/ratings/" @{book_id=$b2.id; customer_id=$cu3.id; stars=4}
Post "/comment/ratings/" @{book_id=$b7.id; customer_id=$cu4.id; stars=5}
Write-Host "  OK: Comments + Ratings added" -ForegroundColor Green

# 8. LOGS
Write-Host "`n[8/8] System Logs..." -ForegroundColor Yellow
Post "/log/logs/" @{service="customer-service"; level="INFO"; message="Customer Nguyen Van An registered successfully"}
Post "/log/logs/" @{service="order-service"; level="INFO"; message="Order #1 created for customer #1, total 430000 VND"}
Post "/log/logs/" @{service="payment-service"; level="INFO"; message="Payment for order #1 initialized with method: online"}
Post "/log/logs/" @{service="ship-service"; level="INFO"; message="Shipment TRK-001 created for order #1"}
Post "/log/logs/" @{service="book-service"; level="WARNING"; message="Stock low for book 'Design Patterns': 10 remaining"}
Post "/log/logs/" @{service="order-service"; level="INFO"; message="Order #3 status updated to DELIVERED"}
Post "/log/logs/" @{service="recommender-service"; level="INFO"; message="AI recommend request processed: category=Lap Trinh, returned 5 books"}
Write-Host "  OK: Logs added" -ForegroundColor Green

Write-Host "`n================================================" -ForegroundColor Cyan
Write-Host " ALL DATA SEEDED SUCCESSFULLY!" -ForegroundColor Green
Write-Host " Open: http://localhost:8000" -ForegroundColor Yellow
Write-Host "================================================`n" -ForegroundColor Cyan
